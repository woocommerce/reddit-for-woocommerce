/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { screen, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

/**
 * Internal dependencies
 */
import LinkedAccounts from './linked-accounts';
import useRedditAccount from '~/hooks/useRedditAccount';
import useRedditAccountConfig from '~/hooks/useRedditAccountConfig';
import { recordRfwEvent } from '~/utils/tracks';

jest.mock( '~/hooks/useRedditAccount', () => jest.fn() );
jest.mock( '~/hooks/useRedditAccountConfig', () => jest.fn() );
jest.mock( '~/utils/tracks', () => ( {
	recordRfwEvent: jest.fn(),
} ) );
jest.mock( './disconnect-modal', () => () => <div>Disconnect modal</div> );

const FULL_CONFIG = {
	business_name: 'R4W Business',
	ad_account_id: 'ad-account-def123',
	ad_account_name: 'R4W Ad Account',
	pixel_id: 'pixel-123',
};

describe( 'LinkedAccounts', () => {
	beforeEach( () => {
		jest.clearAllMocks();
		useRedditAccount.mockReturnValue( { email: 'merchant@example.com' } );
		useRedditAccountConfig.mockReturnValue( FULL_CONFIG );
	} );

	it( 'shows every connection detail when all values exist', () => {
		render( <LinkedAccounts /> );

		[
			'merchant@example.com',
			'Business: R4W Business',
			'Ads account: R4W Ad Account (ad-account-def123)',
			'Pixel ID: pixel-123',
			'Connected',
		].forEach( ( text ) =>
			expect( screen.getByText( text ) ).toBeInTheDocument()
		);
	} );

	it.each( [
		[ 'business', { business_name: '' }, /^Business:/ ],
		[ 'ads account name', { ad_account_name: '' }, /^Ads account:/ ],
		[ 'ads account ID', { ad_account_id: '' }, /^Ads account:/ ],
		[ 'pixel', { pixel_id: '' }, /^Pixel ID:/ ],
	] )( 'omits the line for a missing %s', ( _label, override, pattern ) => {
		useRedditAccountConfig.mockReturnValue( {
			...FULL_CONFIG,
			...override,
		} );
		render( <LinkedAccounts /> );

		expect( screen.queryByText( pattern ) ).not.toBeInTheDocument();
	} );

	it( 'shows the card actions menu in the card header', () => {
		render( <LinkedAccounts /> );

		const header = screen
			.getByRole( 'heading', { name: 'Manage Reddit connection' } )
			.closest( '.rfw-settings-card__header' );

		expect( header ).toContainElement(
			screen.getByRole( 'button', { name: 'Reddit connection actions' } )
		);
	} );

	it( 'opens the disconnect modal from the card actions menu and records the click', async () => {
		const user = userEvent.setup();
		render( <LinkedAccounts /> );

		expect(
			screen.queryByText( /Disconnect modal/ )
		).not.toBeInTheDocument();

		await user.click(
			screen.getByRole( 'button', { name: 'Reddit connection actions' } )
		);
		await user.click(
			screen.getByRole( 'menuitem', { name: 'Disconnect' } )
		);

		expect( screen.getByText( 'Disconnect modal' ) ).toBeInTheDocument();
		expect(
			screen.queryByRole( 'menuitem', { name: 'Disconnect' } )
		).not.toBeInTheDocument();
		expect( recordRfwEvent ).toHaveBeenCalledWith(
			'rfw_disconnect_reddit_account_button_click'
		);
	} );
} );
