<?php
/**
 * Unit tests for the admin Assets class.
 *
 * Ensures admin assets and the localized AdminData (which carries the admin
 * nonce, feed URL and account details) are only exposed to users who can
 * manage the plugin, on the plugin's own wc-admin screens.
 *
 * @package RedditForWooCommerce\Tests\Unit\Admin
 */

namespace RedditForWooCommerce\Tests\Unit\Admin;

use WP_UnitTestCase;
use RedditForWooCommerce\Admin\Assets;
use RedditForWooCommerce\Config;
use RedditForWooCommerce\Utils\Storage\OptionDefaults;
use RedditForWooCommerce\Utils\Storage\Options;

/**
 * @covers \RedditForWooCommerce\Admin\Assets
 * @covers \RedditForWooCommerce\Admin\AdminRoutes
 */
final class AdminAssetsTest extends WP_UnitTestCase {

	/**
	 * Script handle enqueued by the admin Assets class.
	 */
	private const HANDLE = Config::ASSET_HANDLE_PREFIX . 'index';

	/**
	 * Original value of the `$pagenow` global.
	 *
	 * @var string|null
	 */
	private $original_pagenow;

	public function set_up(): void {
		parent::set_up();

		$this->original_pagenow = $GLOBALS['pagenow'] ?? null;
	}

	public function tear_down(): void {
		wp_dequeue_script( self::HANDLE );
		wp_deregister_script( self::HANDLE );
		wp_dequeue_style( self::HANDLE );
		wp_deregister_style( self::HANDLE );

		unset( $_GET['page'], $_GET['path'] );
		$GLOBALS['pagenow'] = $this->original_pagenow;

		parent::tear_down();
	}

	/**
	 * Simulates a request to the given admin script with the given query args.
	 *
	 * @param string $pagenow Admin script name, e.g. `admin.php`.
	 * @param string $path    Value of the `path` query arg.
	 * @param string $page    Value of the `page` query arg.
	 */
	private function visit( string $pagenow, string $path, string $page = 'wc-admin' ): void {
		$GLOBALS['pagenow'] = $pagenow;
		$_GET['page']       = $page;
		$_GET['path']       = $path;
	}

	/**
	 * Returns the inline data localized for the admin script, if any.
	 *
	 * @return string
	 */
	private function get_localized_data(): string {
		return (string) wp_scripts()->get_data( self::HANDLE, 'data' );
	}

	/**
	 * @dataProvider provide_plugin_routes
	 *
	 * @param string $path              Plugin route path.
	 * @param string $onboarding_status Stored onboarding status.
	 */
	public function test_assets_enqueued_for_manager_on_plugin_route( string $path, string $onboarding_status ): void {
		Options::set( OptionDefaults::ONBOARDING_STATUS, $onboarding_status );
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$this->visit( 'admin.php', $path );

		( new Assets() )->enqueue_assets();

		$this->assertTrue( wp_script_is( self::HANDLE, 'enqueued' ) );
		$this->assertStringContainsString( 'adminNonce', $this->get_localized_data() );
	}

	public function provide_plugin_routes(): array {
		$routes = array( '/reddit/start', '/reddit/setup', '/reddit/settings', '/reddit/onboarding' );
		// The menu links to setup or settings depending on onboarding status; the asset gate must not.
		$statuses = array( 'connected', 'disconnected' );
		$cases    = array();

		foreach ( $routes as $route ) {
			foreach ( $statuses as $status ) {
				$cases[ "{$route} ({$status})" ] = array( $route, $status );
			}
		}

		return $cases;
	}

	/**
	 * @dataProvider provide_non_plugin_paths
	 *
	 * @param string $path Value of the `path` query arg.
	 */
	public function test_assets_not_enqueued_for_manager_on_non_plugin_path( string $path ): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$this->visit( 'admin.php', $path );

		( new Assets() )->enqueue_assets();

		$this->assertFalse( wp_script_is( self::HANDLE, 'enqueued' ) );
	}

	public function provide_non_plugin_paths(): array {
		return array(
			'prefix look-alike'       => array( '/redditfoo' ),
			'bare prefix'             => array( '/reddit' ),
			'trailing slash'          => array( '/reddit/settings/' ),
			'unregistered sub-route'  => array( '/reddit/xyz' ),
			'nested under a route'    => array( '/reddit/settings/extra' ),
			'other wc-admin page'     => array( '/analytics/overview' ),
			'wc-admin home (no path)' => array( '' ),
		);
	}

	public function test_assets_not_enqueued_for_manager_on_plugin_route_outside_wc_admin_page(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$this->visit( 'admin.php', '/reddit/settings', 'wc-settings' );

		( new Assets() )->enqueue_assets();

		$this->assertFalse( wp_script_is( self::HANDLE, 'enqueued' ) );
	}

	/**
	 * @dataProvider provide_low_privilege_roles
	 *
	 * @param string $role Role without `manage_woocommerce`.
	 */
	public function test_assets_not_enqueued_for_user_without_capability( string $role ): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => $role ) ) );
		$this->visit( 'admin.php', '/reddit/settings' );

		( new Assets() )->enqueue_assets();

		$this->assertFalse( wp_script_is( self::HANDLE, 'enqueued' ) );
		$this->assertStringNotContainsString( 'adminNonce', $this->get_localized_data() );
	}

	public function provide_low_privilege_roles(): array {
		return array(
			'subscriber'  => array( 'subscriber' ),
			'customer'    => array( 'customer' ),
			'contributor' => array( 'contributor' ),
			'editor'      => array( 'editor' ),
		);
	}

	public function test_assets_not_enqueued_for_user_without_capability_on_forged_screen(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'contributor' ) ) );
		$this->visit( 'profile.php', '/reddit/settings' );

		( new Assets() )->enqueue_assets();

		$this->assertFalse( wp_script_is( self::HANDLE, 'enqueued' ) );
	}

	public function test_assets_not_enqueued_for_manager_outside_wc_admin_entry_point(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$this->visit( 'profile.php', '/reddit/settings' );

		( new Assets() )->enqueue_assets();

		$this->assertFalse( wp_script_is( self::HANDLE, 'enqueued' ) );
	}
}
