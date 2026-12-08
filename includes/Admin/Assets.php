<?php
/**
 * Enqueues admin-specific assets for Reddit for WooCommerce.
 *
 * This class is responsible for loading JavaScript and CSS assets
 * used within the WordPress admin interface. Assets are only loaded
 * on admin pages and are expected to be registered using the plugin’s
 * shared {@see AssetLoader} utility.
 *
 * @package RedditForWooCommerce\Admin
 * @since 0.1.0
 */

namespace RedditForWooCommerce\Admin;

use RedditForWooCommerce\Utils\AssetLoader;
use RedditForWooCommerce\Utils\Storage\Options;
use RedditForWooCommerce\Utils\Storage\OptionDefaults;
use RedditForWooCommerce\ServiceKey;
use RedditForWooCommerce\ServiceContainer;
use RedditForWooCommerce\CsvExporter\ProductExportService;
use RedditForWooCommerce\Utils\Helper;
use RedditForWooCommerce\Utils\OnboardingStatus;
use RedditForWooCommerce\Utils\CurrencyValidator;

/**
 * Handles admin script and style enqueues.
 *
 * Registers the `admin_enqueue_scripts` action to load plugin-specific
 * admin assets such as JavaScript for UI components or custom styles
 * for Gutenberg integrations or settings pages.
 *
 * @since 0.1.0
 */
class Assets {

	/**
	 * Registers WordPress admin-side hooks.
	 *
	 * Hooks into `admin_enqueue_scripts` to enqueue plugin-specific admin scripts and styles.
	 *
	 * @since 0.1.0
	 *
	 * @return void
	 */
	public function register_hooks(): void {
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_assets' ) );
	}

	/**
	 * Enqueues plugin admin assets (JS/CSS).
	 *
	 * Uses the shared {@see AssetLoader} utility to enqueue assets registered with
	 * handles prefixed as `admin`. These assets must be defined in the plugin’s
	 * asset manifest or registered via `wp_register_script()` / `wp_register_style()`.
	 *
	 * @since 0.1.0
	 *
	 * @return void
	 */
	public function enqueue_assets(): void {
		// The localized data includes the admin nonce, feed URL and account details,
		// so only users allowed to manage the plugin may receive it.
		if ( ! Helper::current_user_can_manage() ) {
			return;
		}

		// `page` and `path` are request-controlled, so also require the real wc-admin entry point.
		if ( 'admin.php' !== ( $GLOBALS['pagenow'] ?? '' ) ) {
			return;
		}

		// phpcs:ignore WordPress.Security.NonceVerification.Recommended
		$page = sanitize_text_field( wp_unslash( $_GET['page'] ?? '' ) );

		// Load on every wc-admin page, not only on the Reddit routes. WC Admin
		// moves between its pages client-side, without a new request, so the
		// Reddit routes must already be registered on whichever wc-admin page
		// the merchant starts from. Otherwise the router renders "Sorry, you
		// are not allowed to access this page." for `/reddit/*`.
		if ( 'wc-admin' !== $page ) {
			return;
		}

		$csv_path = Options::get( OptionDefaults::EXPORT_FILE_PATH );

		AssetLoader::enqueue_script( 'index', 'index' );
		AssetLoader::enqueue_style( 'index', 'index' );
		AssetLoader::localize_script(
			'index',
			'AdminData',
			array(
				'setupComplete'       => OnboardingStatus::is_setup_completed(),
				'status'              => Options::get( OptionDefaults::ONBOARDING_STATUS ),
				'step'                => Options::get( OptionDefaults::ONBOARDING_STEP ),
				'adminNonce'          => wp_create_nonce( 'admin_nonce' ),
				'isExportInProgress'  => ServiceContainer::get( ServiceKey::PRODUCT_EXPORT_SERVICE )->job->is_job_in_progress( ProductExportService::ACTION_HOOK ),
				'exportFileUrl'       => file_exists( $csv_path ) ? Options::get( OptionDefaults::EXPORT_FILE_URL ) : '',
				'lastTimestamp'       => Helper::get_formatted_timestamp( Options::get( OptionDefaults::LAST_EXPORT_TIMESTAMP ) ),
				'slug'                => 'rfw',
				'trackingSlug'        => REDDIT_FOR_WOOCOMMERCE_TRACKING_SLUG,
				'pluginVersion'       => REDDIT_FOR_WOOCOMMERCE_VERSION,
				'adsAccountId'        => Options::get( OptionDefaults::AD_ACCOUNT_ID ),
				'prefix'              => Helper::with_prefix( '' ),
				'isCurrencySupported' => CurrencyValidator::is_supported(),
				'supportedCurrencies' => CurrencyValidator::get_supported_currencies(),
			)
		);
	}
}
