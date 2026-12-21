=== Reddit for WooCommerce ===
Contributors: automattic, woocommerce
Tags: woocommerce, woo, reddit, product feed, ads
Tested up to: 7.2
Stable tag: 1.2.0
License: GPLv3
License URI: https://www.gnu.org/licenses/gpl-3.0.html

Integrate your WooCommerce store with Reddit Ads to track conversions and export products for advertising.

== Description ==

Reddit for WooCommerce seamlessly integrates your WooCommerce store with Reddit's powerful advertising platform, enabling you to reach millions of potential customers through engaging visual ads.

Connect your Reddit Business account to automatically sync your product catalog, create targeted advertising campaigns, and track conversions directly from your WooCommerce dashboard. The plugin provides a streamlined setup process with step-by-step guidance to get your first campaign running quickly.

Key features include product catalog export for Reddit's Dynamic Ads, Conversion tracking to measure campaign performance, and Pixel tracking to build custom audiences. The integration works through WooCommerce's Marketing menu, providing a familiar interface for managing your Reddit advertising alongside other marketing channels.

Whether you're looking to increase brand awareness, drive sales, or re-engage existing customers, Reddit for WooCommerce provides the tools you need to create effective advertising campaigns that convert visitors into customers.

== Instructions ==
Getting started with the Reddit for WooCommerce plugin is quick and easy! Just follow these simple steps:

1. Install and activate the plugin.
	- Once activated, go to **Marketing → Reddit** in your WordPress dashboard.
2. Connect your WordPress.com account.
	- On the setup screen, click **Connect** next to **WordPress.com** and sign in.
3. Connect your Reddit Business account.
	- Click **Connect** next to **Reddit** and follow the on-screen steps to sign in to your Reddit Business account.
4. Complete the setup.
	- Once both accounts are connected, click **Continue** to complete the setup process.
5. Manage your settings.
	- You’ll be taken to the settings page where you can turn **Conversions tracking** on or off anytime, or disconnect Reddit if needed.
6. Verify everything is working.
	- In your Reddit Event Manager, confirm that events are being tracked correctly.
	- Check that your product catalog appears in your Reddit dashboard and that your products are syncing properly.

== Instructions to build the plugin ==

- Requires node v24 and NPM v11.
- Requires PHP composer v2.
- Run `npm ci && npm run build` in the plugin's root.
- Use the generated `reddit-for-woocommerce.zip` file.

== External services ==

This plugin connects to a [Reddit](https://www.reddit.com) Business account to automatically sync the product catalog and track pixel and conversions events. For pixel tracking, the plugin loads the pixel script from https://www.redditstatic.com/ and sends product details, order totals, user IP address, and user agent information in the event payload. Tracking runs by default. If a consent management plugin that supports the [WP Consent API](https://wordpress.org/plugins/wp-consent-api/) is active, the plugin checks it each time an event happens and sends nothing while it reports that the shopper hasn't given marketing consent, including right after the shopper withdraws consent on the page they are viewing.

This service is provided by "Reddit, Inc.": [terms of use](https://redditinc.com/policies/user-agreement), [privacy policy](https://www.reddit.com/policies/privacy-policy).

== FAQ ==

= Does the plugin use any external services? =
Yes, it uses a [Jetpack](https://jetpack.com/) account to connect and communicate with the [Reddit](https://www.reddit.com) API.

== Changelog ==

= 1.2.0 - 2026-12-21 =
* Add - REDTWOO-166: Add product level quantity and item price to CAPI events.
* Add - Register Reddit for WooCommerce as a Jetpack connection participant so it appears in Jetpack's connected plugins list.
* Dev - Add WordPress Design System lint and token tooling.
* Dev - Pin the bundled WordPress Design System packages and keep a single copy of `@wordpress/private-apis`.
* Fix - Opening Marketing > Reddit from another WooCommerce admin page no longer shows "Sorry, you are not allowed to access this page.".
* Fix - Prevent fatal errors when WordPress.com token checks fail and preserve the shared connection during timeouts.
* Fix - Send a synthetic purchase event during onboarding instead of data from the latest store order.
* Fix - Send the quantity a shop or archive add-to-cart button adds with the Reddit AddToCart pixel and Conversions API events.
* Fix - Show an error notice instead of a broken page when the WordPress.com connection fails.
* Fix - Stop sending Reddit "Add to cart" events as soon as a shopper withdraws marketing consent, without waiting for a page reload.
* Fix - Validate and rate-limit requests to the public conversion tracking endpoints.
* Tweak - Bump the minimum supported WooCommerce version to 11.2.
* Tweak - Bump WooCommerce "tested up to" version to 11.4.
* Tweak - Bump WordPress "Tested up to" version to 7.2.
* Update - Block creating a catalog file when onboarding with a store that has 0 products.

= 1.1.1 - 2026-11-30 =
* Add - Validate the store currency and block onboarding and catalog creation when it isn't supported by Reddit.
* Fix - Conversions API events no longer fail on page-cached sites, and failed events are always logged.
* Fix - Exclude hidden and password-protected products from the Reddit catalog.
* Fix - Reset the onboarding campaign budget to the recommended value after a campaign is created.
* Fix - Stop campaign creation early with a clear message when no Reddit pixel is connected.
* Tweak - Tighten capability checks for admin screens and AJAX actions.

= 1.1.0 - 2026-11-25 =
* Add - Send hashed customer match keys (email, phone number, external ID) with Reddit conversion events when Advanced Sharing is enabled.
* Dev - Update dompurify to 3.4.18 to resolve Dependabot security alerts.

[See changelog for all versions](https://raw.githubusercontent.com/woocommerce/reddit-for-woocommerce/trunk/changelog.txt).
