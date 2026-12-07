/**
 * External dependencies
 */
import { applyFilters } from '@wordpress/hooks';

jest.mock( './data', () => ( {} ) );

/**
 * Internal dependencies
 */
import './index';

describe( 'Admin page registration', () => {
	const getPage = ( path ) =>
		applyFilters( 'woocommerce_admin_pages_list', [] ).find(
			( page ) => page.path === path
		);

	it( 'turns off the wc-admin header only on the Settings and onboarding pages, which render their own', () => {
		expect( getPage( '/reddit/settings' ).layout ).toEqual( {
			header: false,
		} );
		expect( getPage( '/reddit/setup' ).layout ).toEqual( {
			header: false,
		} );
		expect( getPage( '/reddit/start' ).layout ).toBeUndefined();
	} );
} );
