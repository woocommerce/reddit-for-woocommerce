<?php
/**
 * Unit tests for the ProductIdCacheBuilder class.
 *
 * @package RedditForWooCommerce\Tests\Unit\Admin\Export\Service
 */

namespace RedditForWooCommerce\Tests\Unit\Admin\Export\Service;

use WP_UnitTestCase;
use WC_Product_Simple;
use RedditForWooCommerce\Admin\Export\Service\ProductIdCacheBuilder;
use RedditForWooCommerce\Admin\MetaBox\ChannelVisibilityMetaBox;
use RedditForWooCommerce\Utils\Helper;
use RedditForWooCommerce\Utils\Storage\Options;
use RedditForWooCommerce\Utils\Storage\OptionDefaults;

/**
 * @covers \RedditForWooCommerce\Admin\Export\Service\ProductIdCacheBuilder
 */
class ProductIdCacheBuilderTest extends WP_UnitTestCase {

	/**
	 * Instance under test.
	 *
	 * @var ProductIdCacheBuilder
	 */
	private $builder;

	/**
	 * @var bool Whether the cache_completed action has fired.
	 */
	private $cache_completed_fired;

	public function set_up(): void {
		parent::set_up();

		$this->builder               = new ProductIdCacheBuilder();
		$this->cache_completed_fired = false;

		Options::set( OptionDefaults::EXPORT_PRODUCT_IDS, array() );

		add_action(
			Helper::with_prefix( 'export_products_cache_completed' ),
			function () {
				$this->cache_completed_fired = true;
			}
		);
	}

	public function tear_down(): void {
		remove_all_actions( Helper::with_prefix( 'export_products_cache_completed' ) );
		as_unschedule_all_actions( Helper::with_prefix( ProductIdCacheBuilder::ACTION_HOOK ) );
		Options::delete( OptionDefaults::EXPORT_PRODUCT_IDS );

		parent::tear_down();
	}

	/**
	 * Tests that handle_batch() caches only physical product IDs when a page
	 * contains both physical and virtual products.
	 */
	public function test_handle_batch_caches_only_physical_products(): void {
		$physical = new \WC_Product_Simple();
		$physical->set_name( 'Physical product' );
		$physical->set_status( 'publish' );
		$physical->save();

		$virtual = new \WC_Product_Simple();
		$virtual->set_name( 'Virtual product' );
		$virtual->set_status( 'publish' );
		$virtual->set_virtual( true );
		$virtual->save();

		$this->builder->handle_batch( 1 );

		$cached = Options::get( OptionDefaults::EXPORT_PRODUCT_IDS, array() );

		$this->assertContains( $physical->get_id(), $cached, 'Physical product ID should be cached.' );
		$this->assertNotContains( $virtual->get_id(), $cached, 'Virtual product ID should not be cached.' );

		$this->assertTrue(
			as_has_scheduled_action( Helper::with_prefix( ProductIdCacheBuilder::ACTION_HOOK ), array( 'page' => 2 ) ) !== false,
			'Next page should be enqueued.'
		);
	}

	/**
	 * Tests that handle_batch() enqueues the next page but does not write to
	 * cache when a page contains only virtual/downloadable products.
	 */
	public function test_handle_batch_skips_cache_write_for_all_virtual_page(): void {
		$virtual = new \WC_Product_Simple();
		$virtual->set_name( 'Virtual only' );
		$virtual->set_status( 'publish' );
		$virtual->set_virtual( true );
		$virtual->save();

		$downloadable = new \WC_Product_Simple();
		$downloadable->set_name( 'Downloadable only' );
		$downloadable->set_status( 'publish' );
		$downloadable->set_downloadable( true );
		$downloadable->save();

		$this->builder->handle_batch( 1 );

		$cached = Options::get( OptionDefaults::EXPORT_PRODUCT_IDS, array() );

		$this->assertEmpty( $cached, 'Cache should remain empty when all products are virtual/downloadable.' );

		$this->assertTrue(
			as_has_scheduled_action( Helper::with_prefix( ProductIdCacheBuilder::ACTION_HOOK ), array( 'page' => 2 ) ) !== false,
			'Next page should still be enqueued to continue scanning.'
		);

		$this->assertFalse( $this->cache_completed_fired, 'cache_completed should not fire when raw results are non-empty.' );
	}

	/**
	 * Tests that handle_batch() fires export_products_cache_completed on page 1
	 * when the store has zero published products.
	 */
	public function test_handle_batch_fires_cache_completed_on_empty_page_one(): void {
		$this->builder->handle_batch( 1 );

		$this->assertTrue( $this->cache_completed_fired, 'cache_completed should fire on empty page 1.' );

		$this->assertFalse(
			as_has_scheduled_action( Helper::with_prefix( ProductIdCacheBuilder::ACTION_HOOK ), array( 'page' => 2 ) ),
			'No next page should be enqueued when results are empty.'
		);
	}

	/**
	 * Tests that handle_batch() fires export_products_cache_completed on page > 1
	 * when the query returns empty (end of pagination).
	 */
	public function test_handle_batch_fires_cache_completed_on_empty_subsequent_page(): void {
		$product = new \WC_Product_Simple();
		$product->set_name( 'Page 1 product' );
		$product->set_status( 'publish' );
		$product->save();

		$this->builder->handle_batch( 2 );

		$this->assertTrue( $this->cache_completed_fired, 'cache_completed should fire on empty page 2+.' );

		$this->assertFalse(
			as_has_scheduled_action( Helper::with_prefix( ProductIdCacheBuilder::ACTION_HOOK ), array( 'page' => 3 ) ),
			'No next page should be enqueued when results are empty.'
		);
	}

	/**
	 * Creates a published simple product.
	 *
	 * @param array $props Product props that override the defaults.
	 *
	 * @return int Product ID.
	 */
	private function create_product( array $props = array() ): int {
		$product = new WC_Product_Simple();
		$product->set_props(
			array_merge(
				array(
					'name'          => 'Test product',
					'regular_price' => '10',
					'status'        => 'publish',
				),
				$props
			)
		);

		return $product->save();
	}

	/**
	 * Tests that has_exportable_products() is false when the store has no products.
	 */
	public function test_has_exportable_products_is_false_without_products(): void {
		$this->assertFalse( $this->builder->has_exportable_products() );
	}

	/**
	 * Tests that has_exportable_products() is false when only virtual or downloadable
	 * products are published.
	 */
	public function test_has_exportable_products_is_false_with_only_virtual_and_downloadable_products(): void {
		$this->create_product( array( 'virtual' => true ) );
		$this->create_product( array( 'downloadable' => true ) );

		$this->assertFalse( $this->builder->has_exportable_products() );
	}

	/**
	 * Tests that has_exportable_products() is false when the only physical product
	 * is not published.
	 */
	public function test_has_exportable_products_is_false_with_only_unpublished_physical_products(): void {
		$this->create_product( array( 'status' => 'draft' ) );

		$this->assertFalse( $this->builder->has_exportable_products() );
	}

	/**
	 * Tests that has_exportable_products() is false when the only physical product
	 * is excluded from the Reddit catalog.
	 */
	public function test_has_exportable_products_is_false_when_physical_product_is_excluded_from_catalog(): void {
		$product_id = $this->create_product();
		update_post_meta( $product_id, Helper::with_prefix( ChannelVisibilityMetaBox::CATALOG_ITEM ), '0' );

		$this->assertFalse( $this->builder->has_exportable_products() );
	}

	/**
	 * Tests that has_exportable_products() is false when the only physical product is
	 * hidden, since handle_batch() would leave it out of the export.
	 */
	public function test_has_exportable_products_is_false_with_only_hidden_physical_products(): void {
		$this->create_product( array( 'catalog_visibility' => 'hidden' ) );

		$this->assertFalse( $this->builder->has_exportable_products() );
	}

	/**
	 * Tests that has_exportable_products() is false when the only physical product is
	 * password-protected, since handle_batch() would leave it out of the export.
	 */
	public function test_has_exportable_products_is_false_with_only_password_protected_physical_products(): void {
		$this->create_product( array( 'post_password' => 'secret' ) );

		$this->assertFalse( $this->builder->has_exportable_products() );
	}

	/**
	 * Tests that has_exportable_products() is true when a published physical product exists.
	 */
	public function test_has_exportable_products_is_true_with_a_physical_product(): void {
		$this->create_product( array( 'virtual' => true ) );
		$this->create_product();

		$this->assertTrue( $this->builder->has_exportable_products() );
	}

	private function scan_first_page(): array {
		$this->builder->handle_batch( 1 );

		return Options::get( OptionDefaults::EXPORT_PRODUCT_IDS, array() );
	}

	public function test_handle_batch_excludes_hidden_products(): void {
		$visible_id = $this->create_product();
		$hidden_id  = $this->create_product( array( 'catalog_visibility' => 'hidden' ) );

		$ids = $this->scan_first_page();

		$this->assertContains( $visible_id, $ids );
		$this->assertNotContains( $hidden_id, $ids );
	}

	public function test_handle_batch_excludes_password_protected_products(): void {
		$public_id    = $this->create_product();
		$protected_id = $this->create_product( array( 'post_password' => 'secret' ) );

		$ids = $this->scan_first_page();

		$this->assertContains( $public_id, $ids );
		$this->assertNotContains( $protected_id, $ids );
	}

	public function test_handle_batch_keeps_shop_only_and_search_only_products(): void {
		$shop_only_id   = $this->create_product( array( 'catalog_visibility' => 'catalog' ) );
		$search_only_id = $this->create_product( array( 'catalog_visibility' => 'search' ) );

		$ids = $this->scan_first_page();

		$this->assertContains( $shop_only_id, $ids );
		$this->assertContains( $search_only_id, $ids );
	}

	public function test_handle_batch_keeps_excluding_products_turned_off_in_channel_visibility(): void {
		$included_id = $this->create_product();
		$excluded_id = $this->create_product();
		update_post_meta( $excluded_id, Helper::with_prefix( ChannelVisibilityMetaBox::CATALOG_ITEM ), '0' );

		$ids = $this->scan_first_page();

		$this->assertContains( $included_id, $ids );
		$this->assertNotContains( $excluded_id, $ids );
	}
}
