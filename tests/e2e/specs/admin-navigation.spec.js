/**
 * External dependencies
 */
import { test, expect } from '@playwright/test';

test.describe( 'Admin navigation', () => {
	test.use( { storageState: process.env.ADMINSTATE } );

	// WC Admin intercepts wc-admin links in the sidebar and changes the route
	// client-side, without a new request. The Reddit routes must therefore be
	// registered on the page the merchant starts from, not only on Reddit pages.
	test( 'Opens Marketing > Reddit from another wc-admin page without a reload', async ( {
		page,
	} ) => {
		// Marketing > Overview, not Home: on a fresh site Home redirects to the
		// WooCommerce setup wizard, which has no sidebar.
		await page.goto(
			'/wp-admin/admin.php?page=wc-admin&path=%2Fmarketing',
			{
				waitUntil: 'domcontentloaded',
			}
		);
		await expect(
			page.locator( '.woocommerce-layout__primary' )
		).toBeVisible();

		// Survives only if the route changes without a full page load.
		await page.evaluate( () => ( window.rfwE2eNoReload = true ) );

		const marketingMenu = page.locator(
			'#toplevel_page_woocommerce-marketing'
		);
		await marketingMenu.hover();
		await marketingMenu.locator( 'a', { hasText: /^Reddit$/ } ).click();

		await expect( page ).toHaveURL( /path=%2Freddit%2F/ );
		await expect( page.locator( '.rfw-admin-page' ) ).toBeVisible();
		await expect(
			page.getByText( 'Sorry, you are not allowed to access this page.' )
		).toHaveCount( 0 );
		expect( await page.evaluate( () => window.rfwE2eNoReload ) ).toBe(
			true
		);
	} );
} );
