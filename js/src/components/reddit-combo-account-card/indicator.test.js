/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { screen, render } from '@testing-library/react';

/**
 * Internal dependencies
 */
import Indicator from './indicator';
import useRedditAdsAccount from '~/hooks/useRedditAdsAccount';
import useRedditBusinessAccount from '~/hooks/useRedditBusinessAccount';
import useRedditPixelId from '~/hooks/useRedditPixelId';

jest.mock( '~/hooks/useRedditAdsAccount', () => jest.fn() );
jest.mock( '~/hooks/useRedditBusinessAccount', () => jest.fn() );
jest.mock( '~/hooks/useRedditPixelId', () => jest.fn() );
jest.mock( '~/utils/tracks', () => ( {
	recordRfwEvent: jest.fn(),
} ) );

function mockConnections( { business, ads, pixel } ) {
	useRedditBusinessAccount.mockReturnValue( { hasConnection: business } );
	useRedditAdsAccount.mockReturnValue( { hasConnection: ads } );
	useRedditPixelId.mockReturnValue( { hasConnection: pixel } );
}

describe( 'Indicator', () => {
	it( 'shows a busy, disabled button while the accounts are being connected', () => {
		mockConnections( { business: true, ads: false, pixel: false } );

		render( <Indicator isConnecting /> );

		const button = screen.getByRole( 'button', { name: 'Connecting' } );

		expect( button ).toBeDisabled();
		expect( button ).toHaveClass( 'is-busy' );
	} );

	it( 'keeps the busy button over the connected badge until connecting is done', () => {
		mockConnections( { business: true, ads: true, pixel: true } );

		render( <Indicator isConnecting /> );

		expect(
			screen.getByRole( 'button', { name: 'Connecting' } )
		).toBeInTheDocument();
		expect( screen.queryByText( 'Connected' ) ).not.toBeInTheDocument();
	} );

	it( 'shows the connected badge once every account is connected', () => {
		mockConnections( { business: true, ads: true, pixel: true } );

		render( <Indicator isConnecting={ false } /> );

		expect( screen.getByText( 'Connected' ) ).toBeInTheDocument();
		expect( screen.queryByRole( 'button' ) ).not.toBeInTheDocument();
	} );

	it.each( [
		[ 'business', { business: false, ads: true, pixel: true } ],
		[ 'ads account', { business: true, ads: false, pixel: true } ],
		[ 'pixel', { business: true, ads: true, pixel: false } ],
	] )( 'shows nothing when the %s is missing', ( _label, connections ) => {
		mockConnections( connections );

		const { container } = render( <Indicator isConnecting={ false } /> );

		expect( container ).toBeEmptyDOMElement();
	} );
} );
