/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { resetLocaleData, setLocaleData } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import MainPageHeader from './main-page-header';

describe( 'MainPageHeader', () => {
	beforeEach( () => {
		global.wcSettings.siteTitle = 'My Store &amp; Co';
		document.title = 'Initial title';
	} );

	afterEach( () => {
		delete global.wcSettings.siteTitle;
		delete global.wcSettings.admin;
	} );

	it( 'renders "Reddit" as the only level 1 heading', () => {
		const { container } = render(
			<MainPageHeader sectionTitle="Settings" />
		);

		// The page styles position the header and the first section by this class.
		expect( container.firstChild ).toHaveClass( 'rfw-main-page-header' );

		expect( screen.getAllByRole( 'heading', { level: 1 } ) ).toHaveLength(
			1
		);
		expect(
			screen.getByRole( 'heading', { level: 1, name: 'Reddit' } )
		).toBeInTheDocument();
	} );

	it( 'sets the browser tab title in the wc-admin format with the site title decoded', () => {
		render( <MainPageHeader sectionTitle="Settings" /> );

		expect( document.title ).toBe(
			'Settings ‹ Reddit for WooCommerce ‹ Marketing ‹ WooCommerce ‹ My Store & Co — WooCommerce'
		);
	} );

	it( 'uses the translated WooCommerce name from the wc-admin settings', () => {
		global.wcSettings.admin = { woocommerceTranslation: 'WooCommerce FR' };

		render( <MainPageHeader sectionTitle="Settings" /> );

		expect( document.title ).toBe(
			'Settings ‹ Reddit for WooCommerce ‹ Marketing ‹ WooCommerce FR ‹ My Store & Co — WooCommerce'
		);
	} );

	it( "uses WooCommerce's translation of the wc-admin title format", () => {
		setLocaleData(
			{
				'%1$s &lsaquo; %2$s &#8212; WooCommerce': [
					'%1$s &lsaquo; %2$s &#8212; 우커머스',
				],
			},
			'woocommerce'
		);

		try {
			render( <MainPageHeader sectionTitle="Settings" /> );

			expect( document.title ).toBe(
				'Settings ‹ Reddit for WooCommerce ‹ Marketing ‹ WooCommerce ‹ My Store & Co — 우커머스'
			);
		} finally {
			resetLocaleData( undefined, 'woocommerce' );
		}
	} );

	it( 'leaves the browser tab title alone without a section title', () => {
		render( <MainPageHeader /> );

		expect( document.title ).toBe( 'Initial title' );
	} );
} );
