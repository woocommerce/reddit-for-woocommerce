/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { screen, render } from '@testing-library/react';
import { getHistory, getQuery } from '@woocommerce/navigation';

/**
 * Internal dependencies
 */
import Settings from '.';
import useRedditAccount from '~/hooks/useRedditAccount';
import useRedditAccountConfig from '~/hooks/useRedditAccountConfig';
import useSettings from '~/hooks/useSettings';
import { getOnboardingUrl } from '~/utils/urls';

jest.mock( '@woocommerce/navigation', () => {
	const mockReplace = jest.fn();
	return {
		...jest.requireActual( '@woocommerce/navigation' ),
		getHistory: () => ( { replace: mockReplace } ),
		getQuery: jest.fn( () => ( {} ) ),
	};
} );

jest.mock( '~/hooks/useRedditAccount', () => jest.fn() );
jest.mock( '~/hooks/useRedditAccountConfig', () => jest.fn() );
jest.mock( '~/hooks/useSettings', () => jest.fn() );
jest.mock( '~/hooks/useMenuEffect', () => () => {} );
jest.mock( '~/hooks/useMenuLinkUpdate', () => () => {} );
jest.mock( '~/components/main-page-header', () => () => null );
jest.mock( '~/components/onboarding-success-modal', () => () => (
	<div>Onboarding success modal</div>
) );

const mockCatalogMount = jest.fn();
jest.mock( './product-catalog', () => {
	const { useEffect } = jest.requireActual( '@wordpress/element' );
	return () => {
		useEffect( () => mockCatalogMount(), [] );
		return <div>Product catalog card</div>;
	};
} );
jest.mock( './reddit-ads', () => () => <div>Reddit Ads card</div> );
jest.mock( './data-sharing', () => () => <div>Data sharing card</div> );
jest.mock( './linked-accounts', () => () => <div>Connection card</div> );
jest.mock( '~/components/faqs-card', () => () => <div>FAQ card</div> );

const CARDS = [
	'Product catalog card',
	'Reddit Ads card',
	'Data sharing card',
	'Connection card',
	'FAQ card',
];

function mockResolution( {
	isConnected = true,
	account = true,
	settings = true,
	config = true,
} = {} ) {
	useRedditAccount.mockReturnValue( {
		isConnected,
		hasFinishedResolution: account,
	} );
	useSettings.mockReturnValue( { hasFinishedResolution: settings } );
	useRedditAccountConfig.mockReturnValue( {
		hasFinishedResolution: config,
	} );
}

describe( 'Settings', () => {
	beforeEach( () => {
		jest.clearAllMocks();
		getQuery.mockReturnValue( {} );
	} );

	it.each( [ 'account', 'settings', 'config' ] )(
		'shows only the loading status while the %s request is unresolved',
		( unresolved ) => {
			mockResolution( { [ unresolved ]: false } );
			render( <Settings /> );

			expect(
				screen.getByRole( 'status', { name: 'Loading…' } )
			).toBeInTheDocument();
			CARDS.forEach( ( card ) =>
				expect( screen.queryByText( card ) ).not.toBeInTheDocument()
			);
		}
	);

	it( 'renders every card once all requests have resolved', () => {
		mockResolution();
		render( <Settings /> );

		CARDS.forEach( ( card ) =>
			expect( screen.getByText( card ) ).toBeInTheDocument()
		);
		expect( screen.queryByRole( 'status' ) ).not.toBeInTheDocument();
		expect( getHistory().replace ).not.toHaveBeenCalled();
	} );

	it( 'keeps the cards mounted when a request refetches after the first load', () => {
		mockResolution();
		const { rerender } = render( <Settings /> );

		// Creating a catalog invalidates the account config, so it resolves again.
		mockResolution( { config: false } );
		rerender( <Settings /> );

		CARDS.forEach( ( card ) =>
			expect( screen.getByText( card ) ).toBeInTheDocument()
		);
		expect( mockCatalogMount ).toHaveBeenCalledTimes( 1 );
	} );

	it( 'redirects to onboarding and renders no card when the account is not connected', () => {
		mockResolution( { isConnected: false } );
		render( <Settings /> );

		expect( getHistory().replace ).toHaveBeenCalledWith(
			getOnboardingUrl()
		);
		CARDS.forEach( ( card ) =>
			expect( screen.queryByText( card ) ).not.toBeInTheDocument()
		);
	} );

	it( 'waits for the account request before redirecting to onboarding', () => {
		// `isConnected` is false until the account loads, so redirecting early
		// would send every connected merchant to onboarding.
		mockResolution( { isConnected: false, account: false } );
		const { rerender } = render( <Settings /> );
		expect( getHistory().replace ).not.toHaveBeenCalled();

		mockResolution( { isConnected: false } );
		rerender( <Settings /> );
		expect( getHistory().replace ).toHaveBeenCalledTimes( 1 );
	} );

	it( 'does not redirect to onboarding when the account is disconnected from this page', () => {
		// Disconnecting sends the merchant to Marketing > Overview instead, and an
		// onboarding redirect here would flash the setup modal before that page loads.
		mockResolution();
		const { rerender } = render( <Settings /> );

		mockResolution( { isConnected: false } );
		rerender( <Settings /> );
		expect( getHistory().replace ).not.toHaveBeenCalled();
	} );

	it( 'opens the onboarding success modal with `onboarding=success`', () => {
		getQuery.mockReturnValue( { onboarding: 'success' } );
		mockResolution();
		render( <Settings /> );

		expect(
			screen.getByText( 'Onboarding success modal' )
		).toBeInTheDocument();
	} );
} );
