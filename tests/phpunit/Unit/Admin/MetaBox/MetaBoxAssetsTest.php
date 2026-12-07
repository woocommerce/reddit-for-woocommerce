<?php
/**
 * Tests for conditional Edit Order and Edit Product meta box assets.
 *
 * @package RedditForWooCommerce\Tests\Unit\Admin\MetaBox
 */

namespace RedditForWooCommerce\Tests\Unit\Admin\MetaBox {

use Automattic\WooCommerce\Internal\Admin\Orders\PageController;
use Automattic\WooCommerce\Utilities\OrderUtil;
use RedditForWooCommerce\Admin\MetaBox\ChannelVisibilityMetaBox;
use RedditForWooCommerce\Admin\MetaBox\MetaBoxAssets;
use RedditForWooCommerce\Admin\MetaBox\OrderAttributionData;
use RedditForWooCommerce\Config;
use WP_UnitTestCase;
use RedditForWooCommerce\Utils\Helper;
use RedditForWooCommerce\Utils\Storage\OptionDefaults;
use RedditForWooCommerce\Utils\Storage\Options;

/**
 * @covers \RedditForWooCommerce\Admin\MetaBox\MetaBoxAssets
 */
final class MetaBoxAssetsTest extends WP_UnitTestCase {

	private const SCRIPT_HANDLE_ORDER = 'order-attribution';

	private const SCRIPT_HANDLE_CHANNEL = 'channel-visibility-meta-box';

	public function set_up(): void {
		parent::set_up();

		wp_mkdir_p( REDDIT_FOR_WOOCOMMERCE_PLUGIN_BUILD_PATH );

		foreach ( array( self::SCRIPT_HANDLE_ORDER, self::SCRIPT_HANDLE_CHANNEL ) as $basename ) {
			file_put_contents( REDDIT_FOR_WOOCOMMERCE_PLUGIN_BUILD_PATH . $basename . '.js', '// test script' );
			file_put_contents(
				REDDIT_FOR_WOOCOMMERCE_PLUGIN_BUILD_PATH . $basename . '.js.asset.php',
				'<?php return [ "dependencies" => [], "version" => "1.0.0" ];'
			);
		}

		wp_deregister_script( Config::ASSET_HANDLE_PREFIX . self::SCRIPT_HANDLE_ORDER );
		wp_deregister_script( Config::ASSET_HANDLE_PREFIX . self::SCRIPT_HANDLE_CHANNEL );
	}

	public function tear_down(): void {
		$this->cleanup_metabox_build_scripts();
		parent::tear_down();
	}

	public function test_payload_flags_onboarding_complete_without_campaign_when_connected_without_campaigns(): void {
		Options::set( OptionDefaults::ONBOARDING_STATUS, 'connected' );
		Options::set( OptionDefaults::CAMPAIGN_IDS, array() );

		$asset = new MetaBoxAssetsTestDouble();
		$asset->set_should_enqueue( true );

		$asset->enqueue_assets();

		$decoded = $this->decode_registered_metabox_payload();

		$this->assert_metabox_payload_bool( $decoded['onboardingComplete'] ?? null, true );
		$this->assert_metabox_payload_bool( $decoded['hasCampaign'] ?? null, false );
		$this->assertArrayHasKey( 'orderAttributionSource', $decoded );
		$this->assertNull( $decoded['orderAttributionSource'] );
	}

	public function test_payload_flags_onboarding_incomplete_with_campaign_when_disconnected_with_campaigns(): void {
		Options::set( OptionDefaults::ONBOARDING_STATUS, 'disconnected' );
		Options::set( OptionDefaults::CAMPAIGN_IDS, array( 'c1_12345' ) );

		$asset = new MetaBoxAssetsTestDouble();
		$asset->set_should_enqueue( true );

		$asset->enqueue_assets();

		$decoded = $this->decode_registered_metabox_payload();

		$this->assert_metabox_payload_bool( $decoded['onboardingComplete'] ?? null, false );
		$this->assert_metabox_payload_bool( $decoded['hasCampaign'] ?? null, true );
	}

	/**
	 * @dataProvider provide_non_meta_box_screens
	 *
	 * @param array<string,string> $get       Query args of the request.
	 * @param string               $screen_id Screen id of the request.
	 */
	public function test_no_meta_box_bundle_enqueued_on_screen_without_meta_box( array $get, string $screen_id ): void {
		$this->run_real_enqueue_in_admin_screen_context( $get, $screen_id );

		$this->assertFalse( wp_script_is( Config::ASSET_HANDLE_PREFIX . self::SCRIPT_HANDLE_ORDER, 'enqueued' ) );
		$this->assert_channel_visibility_bundle_not_enqueued();
	}

	public function provide_non_meta_box_screens(): array {
		return array(
			'dashboard'                => array( array(), 'dashboard' ),
			'plugin admin app'         => array( array( 'page' => 'wc-admin' ), 'woocommerce_page_wc-admin' ),
			'WooCommerce settings tab' => array( array( 'page' => 'wc-settings' ), 'woocommerce_page_wc-settings' ),
		);
	}

	public function test_channel_bundle_with_default_payload_enqueued_on_product_edit_screen(): void {
		$product = \WC_Helper_Product::create_simple_product();

		$this->run_real_enqueue_on_product_edit_screen( $product->get_id() );

		$this->assertFalse(
			wp_script_is( Config::ASSET_HANDLE_PREFIX . self::SCRIPT_HANDLE_ORDER, 'enqueued' ),
			'Expected order-attribution absent when editing a product.'
		);
		$this->assertTrue(
			wp_script_is( Config::ASSET_HANDLE_PREFIX . self::SCRIPT_HANDLE_CHANNEL, 'enqueued' ),
			'Expected channel-visibility-meta-box on product edit.'
		);
		$payload = $this->decode_registered_metabox_payload( self::SCRIPT_HANDLE_CHANNEL );

		$this->assertSame(
			array(
				'field_name'           => 'reddit_for_woocommerce_product_catalog_item',
				'product_catalog_item' => '1',
				'product_is_visible'   => true,
			),
			$payload['channelVisibility'] ?? null
		);
		// The order and channel payloads are built separately; order-only keys must not leak into the product screen.
		$this->assertArrayNotHasKey( 'hasCampaign', $payload );
		$this->assertArrayNotHasKey( 'orderAttributionSource', $payload );
	}

	public function test_channel_visibility_meta_read_once_per_enqueue_on_product_edit_screen(): void {
		$product_id = \WC_Helper_Product::create_simple_product()->get_id();
		$field_name = Helper::with_prefix( ChannelVisibilityMetaBox::CATALOG_ITEM );
		$read_count = 0;

		add_filter(
			'get_post_metadata',
			static function ( $value, $meta_post_id, $meta_key ) use ( &$read_count, $product_id, $field_name ) {
				if ( $meta_post_id === $product_id && $meta_key === $field_name ) {
					++$read_count;
				}

				return $value;
			},
			10,
			3
		);

		$this->run_real_enqueue_on_product_edit_screen( $product_id );

		$this->assertSame( 1, $read_count );
	}

	public function test_channel_bundle_not_enqueued_on_product_screen_without_global_post(): void {
		$product = \WC_Helper_Product::create_simple_product();

		$this->run_real_enqueue_in_admin_screen_context(
			array(
				'post'   => (string) $product->get_id(),
				'action' => 'edit',
			),
			'product'
		);

		$this->assert_channel_visibility_bundle_not_enqueued();
	}

	public function test_channel_payload_keeps_stored_catalog_exclusion_on_product_edit_screen(): void {
		$product = \WC_Helper_Product::create_simple_product();
		update_post_meta( $product->get_id(), Helper::with_prefix( ChannelVisibilityMetaBox::CATALOG_ITEM ), '0' );

		$this->run_real_enqueue_on_product_edit_screen( $product->get_id() );

		$decoded = $this->decode_registered_metabox_payload( self::SCRIPT_HANDLE_CHANNEL );
		$this->assertSame( '0', $decoded['channelVisibility']['product_catalog_item'] ?? null );
	}

	public function test_channel_payload_flags_hidden_product_as_not_visible_on_product_edit_screen(): void {
		$product = \WC_Helper_Product::create_simple_product();
		$product->set_catalog_visibility( 'hidden' );
		$product->save();

		$this->run_real_enqueue_on_product_edit_screen( $product->get_id() );

		$decoded = $this->decode_registered_metabox_payload( self::SCRIPT_HANDLE_CHANNEL );
		$this->assert_metabox_payload_bool( $decoded['channelVisibility']['product_is_visible'] ?? null, false );
	}

	public function test_order_bundle_enqueued_on_legacy_shop_order_edit_screen(): void {
		if ( OrderUtil::custom_orders_table_usage_is_enabled() ) {
			$this->markTestSkipped(
				'Legacy orders screen test only applies when WooCommerce CPT orders are authoritative (HPOS off).'
			);
		}

		$order = \WC_Helper_Order::create_order();

		try {
			$this->run_legacy_shop_order_edit_enqueue( $order->get_id() );

			$this->assertTrue(
				OrderAttributionData::is_wc_order_edit_screen(),
				'Test bootstrap did not produce a legacy Edit Order screen.'
			);
			$this->assertTrue(
				wp_script_is( Config::ASSET_HANDLE_PREFIX . self::SCRIPT_HANDLE_ORDER, 'enqueued' ),
				'Expected order-attribution on legacy Edit Order screen.'
			);
			$this->assert_channel_visibility_bundle_not_enqueued();
		} finally {
			unset( $GLOBALS['reddit_for_woocommerce_tests_filter_input_get_post_id'] );
		}
	}

	public function test_order_bundle_enqueued_on_hpos_order_edit_screen(): void {
		if ( ! OrderUtil::custom_orders_table_usage_is_enabled() ) {
			$this->markTestSkipped( 'Requires HPOS (custom order tables) as authoritative order store.' );
		}

		global $pagenow, $plugin_page;
		$pagenow_backup     = isset( $GLOBALS['pagenow'] ) ? $GLOBALS['pagenow'] : null;
		$plugin_page_backup = isset( $GLOBALS['plugin_page'] ) ? $GLOBALS['plugin_page'] : null;

		$order = \WC_Helper_Order::create_order();

		try {
			self::ensure_admin_request_context_for_tests();

			wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
			$this->purge_metabox_script_registration_state();

			// phpcs:disable WordPress.WP.GlobalVariablesOverride.Prohibited -- Mirrors WooCommerce PageControllerTest HPOS bootstrap.
			$pagenow     = 'admin.php';
			$plugin_page = 'wc-orders';
			// phpcs:enable WordPress.WP.GlobalVariablesOverride.Prohibited

			$_GET = array(
				'page'   => 'wc-orders',
				'action' => 'edit',
				'id'     => (string) $order->get_id(),
			);

			$controller = wc_get_container()->get( PageController::class );
			$controller->setup();

			self::maybe_load_wp_screen_helpers();
			set_current_screen( 'woocommerce_page_wc-orders' );
			do_action( 'current_screen', get_current_screen() );

			( new MetaBoxAssets() )->enqueue_assets();

			$this->assertTrue(
				OrderAttributionData::is_wc_order_edit_screen(),
				'Order edit screen helper should be true after PageController::setup() on HPOS edit URL.'
			);
			$this->assertTrue(
				wp_script_is( Config::ASSET_HANDLE_PREFIX . self::SCRIPT_HANDLE_ORDER, 'enqueued' ),
				'Expected order-attribution on HPOS Edit Order screen.'
			);
			$this->assert_channel_visibility_bundle_not_enqueued();
		} finally {
			if ( OrderUtil::custom_orders_table_usage_is_enabled() ) {
				// phpcs:disable WordPress.WP.GlobalVariablesOverride.Prohibited
				$pagenow     = 'admin.php';
				$plugin_page = 'wc-orders';
				// phpcs:enable WordPress.WP.GlobalVariablesOverride.Prohibited
				$_GET = array(
					'page' => 'wc-orders',
				);
				wc_get_container()->get( PageController::class )->setup();
			}

			// phpcs:disable WordPress.WP.GlobalVariablesOverride.Prohibited
			if ( null !== $pagenow_backup ) {
				$pagenow = $pagenow_backup;
			} else {
				unset( $GLOBALS['pagenow'] );
			}
			if ( null !== $plugin_page_backup ) {
				$plugin_page = $plugin_page_backup;
			} else {
				unset( $GLOBALS['plugin_page'] );
			}
			// phpcs:enable WordPress.WP.GlobalVariablesOverride.Prohibited
		}
	}

	/**
	 * Legacy CPT order edit: PageController uses filter_input( INPUT_GET, 'post' ), which often does not
	 * see $_GET mutated at runtime in PHPUnit. Mirror WooCommerce PageControllerTest bootstrap.
	 *
	 * @param int $order_id Order post ID.
	 * @return void
	 */
	private function run_legacy_shop_order_edit_enqueue( int $order_id ): void {
		global $reddit_for_woocommerce_tests_filter_input_get_post_id;

		self::ensure_admin_request_context_for_tests();

		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );

		$this->purge_metabox_script_registration_state();

		$_GET = array(
			'post'   => (string) $order_id,
			'action' => 'edit',
		);

		$reddit_for_woocommerce_tests_filter_input_get_post_id = $order_id;

		self::maybe_load_wp_screen_helpers();
		set_current_screen();
		$screen = get_current_screen();
		$this->assertNotNull( $screen );
		$screen->post_type = 'shop_order';
		$screen->base      = 'post';
		do_action( 'current_screen', $screen );

		( new MetaBoxAssets() )->enqueue_assets();
	}

	/**
	 * wp_localize_script JSON may decode booleans as 1/0 or "1"/"" depending on WP/WC pipeline — treat loosely.
	 *
	 * @param mixed $value   Raw decoded value.
	 * @param bool  $expected Expected truthiness.
	 * @return void
	 */
	private function assert_metabox_payload_bool( $value, bool $expected ): void {
		$actual = filter_var( $value, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE );
		if ( null === $actual ) {
			$actual = (bool) $value;
		}
		$this->assertSame( $expected, $actual, 'Localized boolean field should match expected truthiness.' );
	}

	/**
	 * Runs the real enqueue on the Edit Product screen of the given product.
	 *
	 * @param int $product_id Product ID.
	 * @return void
	 */
	private function run_real_enqueue_on_product_edit_screen( int $product_id ): void {
		// phpcs:ignore WordPress.WP.GlobalVariablesOverride.Prohibited -- The harness resets $post after each test.
		$GLOBALS['post'] = get_post( $product_id );

		$this->run_real_enqueue_in_admin_screen_context(
			array(
				'post'   => (string) $product_id,
				'action' => 'edit',
			),
			'product'
		);
	}

	/**
	 * @param array<string,string> $get Query parameters (admin context).
	 * @param string               $screen_id WordPress {@see WP_Screen} id passed to {@see set_current_screen()}.
	 */
	private function run_real_enqueue_in_admin_screen_context( array $get, string $screen_id ): void {
		self::ensure_admin_request_context_for_tests();

		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );

		$this->purge_metabox_script_registration_state();

		$_GET = $get;

		self::maybe_load_wp_screen_helpers();
		set_current_screen( $screen_id );
		do_action( 'current_screen', get_current_screen() );

		( new MetaBoxAssets() )->enqueue_assets();
	}

	/**
	 * @return void
	 */
	private static function ensure_admin_request_context_for_tests(): void {
		if ( ! defined( 'WP_ADMIN' ) ) {
			define( 'WP_ADMIN', true );
		}

		self::maybe_load_wp_screen_helpers();
	}

	/**
	 * @return void
	 */
	private function purge_metabox_script_registration_state(): void {
		foreach ( array( self::SCRIPT_HANDLE_ORDER, self::SCRIPT_HANDLE_CHANNEL ) as $basename ) {
			$prefixed_handle = Config::ASSET_HANDLE_PREFIX . $basename;
			wp_dequeue_script( $prefixed_handle );
			wp_deregister_script( $prefixed_handle );
		}
	}

	/**
	 * @return void
	 */
	private static function maybe_load_wp_screen_helpers(): void {
		if ( function_exists( 'set_current_screen' ) ) {
			return;
		}

		require_once ABSPATH . 'wp-admin/includes/screen.php';
	}

	/**
	 * @return void
	 */
	private function cleanup_metabox_build_scripts(): void {
		foreach ( array( self::SCRIPT_HANDLE_ORDER, self::SCRIPT_HANDLE_CHANNEL ) as $basename ) {
			$prefixed_handle = Config::ASSET_HANDLE_PREFIX . $basename;
			wp_dequeue_script( $prefixed_handle );
			wp_deregister_script( $prefixed_handle );
			@unlink( REDDIT_FOR_WOOCOMMERCE_PLUGIN_BUILD_PATH . $basename . '.js' ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged
			@unlink( REDDIT_FOR_WOOCOMMERCE_PLUGIN_BUILD_PATH . $basename . '.js.asset.php' ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged
		}
	}

	/**
	 * @param string $script_basename Unprefixed script basename (e.g. order-attribution).
	 * @return array<mixed,mixed>
	 */
	private function decode_registered_metabox_payload( string $script_basename = self::SCRIPT_HANDLE_ORDER ): array {
		global $wp_scripts;

		$handle     = Config::ASSET_HANDLE_PREFIX . $script_basename;
		$registered = $wp_scripts->registered[ $handle ] ?? null;

		$this->assertNotNull( $registered );

		$data_str = isset( $registered->extra['data'] ) ? (string) $registered->extra['data'] : ''; // phpcs:ignore Squiz.Commenting.InlineComment.InvalidEndChar

		$this->assertStringContainsString( 'var redditAdsMetaBoxData =', $data_str );

		$metabox_at = strpos( $data_str, 'var redditAdsMetaBoxData' );
		$this->assertNotFalse( $metabox_at );
		$equals_at = strpos( $data_str, '=', $metabox_at );
		$this->assertNotFalse( $equals_at );
		$brace_left = strpos( $data_str, '{', $equals_at );
		$this->assertNotFalse( $brace_left );
		$brace_right = strrpos( $data_str, '}' );
		$this->assertNotFalse( $brace_right );
		$json_fragment = substr( $data_str, $brace_left, $brace_right - $brace_left + 1 );

		$decoded = json_decode( $json_fragment, true );
		if ( JSON_ERROR_NONE !== json_last_error() || ! is_array( $decoded ) ) {
			$this->fail( 'Could not json_decode redditAdsMetaBoxData blob: ' . (string) json_last_error_msg() );
		}

		return $decoded;
	}

	/**
	 * @return void
	 */
	private function assert_channel_visibility_bundle_not_enqueued(): void {
		$this->assertFalse(
			wp_script_is( Config::ASSET_HANDLE_PREFIX . self::SCRIPT_HANDLE_CHANNEL, 'enqueued' ),
			'Expected channel-visibility-meta-box absent on this screen.'
		);
	}

}

/**
 * Test harness with controllable enqueue gate so OrderUtil/current_screen bootstrap is isolated.
 *
 * @internal
 */
final class MetaBoxAssetsTestDouble extends MetaBoxAssets {

	private $should_enqueue = false;

	public function set_should_enqueue( bool $flag ): void {
		$this->should_enqueue = $flag;
	}

	protected function should_enqueue_order_attribution_bundle(): bool {
		return $this->should_enqueue;
	}
}

}

namespace Automattic\WooCommerce\Internal\Admin\Orders {

	if ( ! function_exists( __NAMESPACE__ . '\\filter_input' ) ) {

		/**
		 * PHPUnit often mutates $_GET after bootstrap; PHP's filter_input( INPUT_GET, ... ) may not reflect that.
		 * WooCommerce PageController uses filter_input for legacy CPT order edit detection (see PageControllerTest).
		 *
		 * @param int               $type    INPUT_* constant.
		 * @param string|null       $key     Variable name.
		 * @param int               $filter  Filter constant.
		 * @param array<int|string> $options Filter options.
		 * @return mixed
		 */
		function filter_input( $type, $key = null, $filter = FILTER_DEFAULT, $options = 0 ) { // phpcs:ignore Universal.NamingConventions.NoReservedKeywordParameterNames.filter_inputFound
			if ( isset( $GLOBALS['reddit_for_woocommerce_tests_filter_input_get_post_id'] )
				&& INPUT_GET === $type
				&& 'post' === $key
				&& FILTER_VALIDATE_INT === $filter
			) {
				return (int) $GLOBALS['reddit_for_woocommerce_tests_filter_input_get_post_id'];
			}

			// Forward explicitly — func_get_args() after parameter use breaks PHPCompat / PHP 7+ inspection rules.
			return \filter_input( $type, (string) $key, $filter, $options );
		}
	}
}
