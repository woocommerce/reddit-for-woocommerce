<?php
/**
 * The plugin's wc-admin route paths.
 *
 * @package RedditForWooCommerce\Admin
 * @since n.e.x.t
 */

namespace RedditForWooCommerce\Admin;

/**
 * Single source of the `path` values the plugin's wc-admin screens use.
 *
 * Keep this list in sync with `pluginAdminPages` in `js/src/index.js`. A route
 * the JS app renders but this list omits still works after in-app navigation,
 * but loses its assets on a full page load or a deep link.
 *
 * @since n.e.x.t
 */
final class AdminRoutes {

	/**
	 * Get started screen.
	 *
	 * @var string
	 */
	public const START = '/reddit/start';

	/**
	 * Setup wizard screen, linked from the menu until onboarding completes.
	 *
	 * @var string
	 */
	public const SETUP = '/reddit/setup';

	/**
	 * Settings screen, linked from the menu once onboarding completes.
	 *
	 * @var string
	 */
	public const SETTINGS = '/reddit/settings';

	/**
	 * Standalone onboarding page registered with wc-admin.
	 *
	 * @var string
	 */
	public const ONBOARDING = '/reddit/onboarding';

	/**
	 * Every route path the plugin serves, regardless of onboarding status.
	 *
	 * @var string[]
	 */
	private const ALL = array(
		self::START,
		self::SETUP,
		self::SETTINGS,
		self::ONBOARDING,
	);

	/**
	 * Whether the given wc-admin `path` is one of the plugin's screens.
	 *
	 * @since n.e.x.t
	 *
	 * @param string $path The wc-admin `path` query arg.
	 * @return bool
	 */
	public static function is_plugin_route( string $path ): bool {
		return in_array( $path, self::ALL, true );
	}
}
