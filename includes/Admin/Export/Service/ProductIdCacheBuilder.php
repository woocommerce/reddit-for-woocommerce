<?php
/**
 * Queues and caches exportable product IDs in a memory-safe way using Action Scheduler.
 *
 * This service class scans eligible WooCommerce products for export in paginated batches,
 * stores the resulting product IDs in a persistent WordPress option, and coordinates
 * the batch processing using Action Scheduler.
 *
 * It ensures memory safety and execution time limits by scanning one page per job,
 * making it suitable for large catalogs with thousands of products.
 *
 * @package RedditForWooCommerce\Admin\Export\Service
 * @since 0.1.0
 */

namespace RedditForWooCommerce\Admin\Export\Service;

use RedditForWooCommerce\Admin\Export\Contract\CacheBuilderInterface;
use RedditForWooCommerce\Config;
use RedditForWooCommerce\Admin\MetaBox\ChannelVisibilityMetaBox;
use RedditForWooCommerce\Utils\Helper;
use RedditForWooCommerce\Utils\Storage\Options;
use RedditForWooCommerce\Utils\Storage\OptionDefaults;

/**
 * Queues product ID scanning in pages and stores results in a shared WordPress option.
 *
 * This class is responsible for building a list of exportable product IDs. It executes
 * one Action Scheduler job per page of results, filtering only those products marked
 * with the custom meta key indicating export eligibility.
 *
 * The full list is cached in {@see OptionDefaults::EXPORT_PRODUCT_IDS} for later use by
 * export workers like {@see ProductExportService}.
 *
 * Caching the list of exportable product IDs before the actual export ensures consistency,
 * even if new products are added or existing ones are removed during the export process.
 * This avoids potential inconsistencies in batch boundaries caused by a changing product catalog.
 *
 * @since 0.1.0
 */
class ProductIdCacheBuilder implements CacheBuilderInterface {

	/**
	 * Action Scheduler hook name for scanning each page of product IDs.
	 *
	 * This hook is scheduled once per page in the exportable product list.
	 *
	 * @since 0.1.0
	 */
	public const ACTION_HOOK = 'scan_exportable_product_ids_page';

	/**
	 * Number of products to query per page.
	 *
	 * Increasing this may reduce the number of jobs at the cost of memory usage.
	 *
	 * @since 0.1.0
	 */
	const BATCH_SIZE = 50;

	/**
	 * The constructor function.
	 *
	 * @since 0.1.0
	 */
	public function __construct() {
		add_action(
			'woocommerce_product_data_store_cpt_get_products_query',
			array( $this, 'query_products_by_meta' ),
			10,
			2
		);

		add_action(
			'woocommerce_product_data_store_cpt_get_products_query',
			array( $this, 'exclude_hidden_and_protected_products' ),
			10,
			2
		);
	}

	/**
	 * Registers the Action Scheduler hook for scanning product IDs.
	 *
	 * This method is typically called during plugin initialization.
	 * It binds the asynchronous hook name to the `handle_batch()` method.
	 *
	 * @since 0.1.0
	 *
	 * @return void
	 */
	public function register(): void {
		add_action(
			Helper::with_prefix( self::ACTION_HOOK ),
			array( $this, 'handle_batch' ),
			10,
			1
		);
	}

	/**
	 * Starts the product scanning process.
	 *
	 * Clears any previously cached product IDs and enqueues the first page for processing.
	 * This method is typically triggered manually before export starts.
	 *
	 * @since 0.1.0
	 *
	 * @return void
	 */
	public function build_and_cache(): void {
		Options::set( OptionDefaults::EXPORT_PRODUCT_IDS, array() );

		as_enqueue_async_action(
			Helper::with_prefix( self::ACTION_HOOK ),
			array( 'page' => 1 ),
			Config::PLUGIN_SLUG
		);
	}

	/**
	 * Processes a single page of exportable products and schedules the next page.
	 *
	 * This method is invoked via Action Scheduler. It retrieves one page of product
	 * IDs that match the export eligibility meta key, appends them to the cached list,
	 * and enqueues the next page.
	 *
	 * If the current page returns no results from the database, it fires a custom
	 * action to indicate that the caching process has completed.
	 *
	 * When results are found, each product is checked to ensure it is physical
	 * (not virtual and not downloadable). Only physical product IDs are cached.
	 * If a page contains results but none are physical, the next page is still
	 * enqueued to continue scanning.
	 *
	 * @since 0.1.0
	 *
	 * @param int $page The current page to process (starts at 1).
	 * @return void
	 */
	public function handle_batch( int $page ): void {
		$page = $page > 1 ? $page : 1;

		$query_args = array(
			'limit'                               => self::BATCH_SIZE,
			'page'                                => $page,
			'status'                              => 'publish',
			'return'                              => 'ids',
			'reddit_meta_key'                     => Helper::with_prefix( ChannelVisibilityMetaBox::CATALOG_ITEM ),
			'reddit_exclude_hidden_and_protected' => true,
		);

		$query   = new \WC_Product_Query( $query_args );
		$results = $query->get_products();

		if ( empty( $results ) ) {
			/**
			 * Fires when exportable product IDs have been cached and export can begin.
			 *
			 * This hook is triggered after the cache builder has finished scanning and storing
			 * the list of product IDs to be exported. It signals that the export writing process
			 * (e.g., CSV generation) can now be initiated.
			 *
			 * It also fires when no product qualifies for export, in which case the cached
			 * list is empty and no CSV is written.
			 *
			 * @since 0.1.0
			 *
			 * @hook reddit_for_woocommerce_export_products_cache_completed
			 */
			do_action( Helper::with_prefix( 'export_products_cache_completed' ) );
			return;
		}

		$physical_ids = array();
		foreach ( $results as $product_id ) {
			$product = wc_get_product( $product_id );
			if ( $product && ! $product->is_virtual() && ! $product->is_downloadable() ) {
				$physical_ids[] = (int) $product_id;
			}
		}

		if ( ! empty( $physical_ids ) ) {
			$existing = Options::get( OptionDefaults::EXPORT_PRODUCT_IDS, array() );
			$existing = array_unique( array_merge( $existing, $physical_ids ) );
			Options::set( OptionDefaults::EXPORT_PRODUCT_IDS, $existing );
		}

		as_enqueue_async_action(
			Helper::with_prefix( self::ACTION_HOOK ),
			array( 'page' => $page + 1 ),
			Config::PLUGIN_SLUG
		);
	}

	/**
	 * Whether at least one published product would be exported.
	 *
	 * Uses the same rules as handle_batch(): the product must be visible in the Reddit
	 * catalog, not hidden or password-protected, and physical (not virtual and not
	 * downloadable).
	 *
	 * @since n.e.x.t
	 *
	 * @return bool
	 */
	public function has_exportable_products(): bool {
		$query = new \WC_Product_Query(
			array(
				'limit'                               => 1,
				'status'                              => 'publish',
				'return'                              => 'ids',
				'virtual'                             => false,
				'downloadable'                        => false,
				'reddit_meta_key'                     => Helper::with_prefix( ChannelVisibilityMetaBox::CATALOG_ITEM ),
				'reddit_exclude_hidden_and_protected' => true,
			)
		);

		return ! empty( $query->get_products() );
	}

	/**
	 * Filters product query to only return the product if they
	 * don't contain the `product_catalog_item` meta key OR
	 * if they contain the meta key `product_catalog_item` with
	 * a value of '1'.
	 *
	 * @since 0.1.0
	 *
	 * @param array $query      WooCommerce Products query args.
	 * @param array $query_vars Query vars.
	 *
	 * @return array
	 */
	public function query_products_by_meta( $query, $query_vars ) {
		if ( ! empty( $query_vars['reddit_meta_key'] ) ) {
			$query['meta_query'][] = array(
				'relation' => 'OR',
				array(
					'key'     => $query_vars['reddit_meta_key'],
					'value'   => '1',
					'compare' => '=',
				),
				array(
					'key'     => $query_vars['reddit_meta_key'],
					'compare' => 'NOT EXISTS',
				),
			);
		}

		return $query;
	}

	/**
	 * Filters the product query to drop products the merchant keeps off the storefront.
	 *
	 * Password-protected products are dropped, because the export would otherwise
	 * publish the description the password protects. Products with catalog visibility
	 * "Hidden" are dropped too. WooCommerce stores "Hidden" as both the
	 * `exclude-from-catalog` and `exclude-from-search` terms, so a product is dropped
	 * only when it has both. "Shop only" and "Search results only" products have one
	 * of the terms and are still listed publicly, so they stay in.
	 *
	 * @since n.e.x.t
	 *
	 * @param array $query      WP_Query args built by the WooCommerce product data store.
	 * @param array $query_vars WooCommerce product query vars.
	 *
	 * @return array
	 */
	public function exclude_hidden_and_protected_products( $query, $query_vars ) {
		if ( ! is_array( $query ) || empty( $query_vars['reddit_exclude_hidden_and_protected'] ) ) {
			return $query;
		}

		$query['has_password'] = false;

		// Match by slug: wc_get_product_visibility_term_ids() caches term IDs for the
		// request, and those go stale when the terms are recreated.
		$query['tax_query'][] = array(
			'relation' => 'OR',
			array(
				'taxonomy' => 'product_visibility',
				'field'    => 'slug',
				'terms'    => array( 'exclude-from-catalog' ),
				'operator' => 'NOT IN',
			),
			array(
				'taxonomy' => 'product_visibility',
				'field'    => 'slug',
				'terms'    => array( 'exclude-from-search' ),
				'operator' => 'NOT IN',
			),
		);

		return $query;
	}
}
