/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { screen, render } from '@testing-library/react';

/**
 * Internal dependencies
 */
import SetupAccounts from '.';
import useJetpackAccount from '~/hooks/useJetpackAccount';
import useRedditAccount from '~/hooks/useRedditAccount';

jest.mock( '~/hooks/useJetpackAccount', () => jest.fn() );
jest.mock( '~/hooks/useRedditAccount', () => jest.fn() );
jest.mock( '~/hooks/useRedditAccountConfig', () => () => ( {} ) );
jest.mock( '~/hooks/useRedditAdsAccount', () => () => ( {} ) );
jest.mock( '~/hooks/useRedditBusinessAccount', () => () => ( {} ) );
jest.mock( '~/hooks/useRedditPixelId', () => () => ( {} ) );
jest.mock( '~/data', () => ( {
	useAppDispatch: () => ( {
		updateSettings: jest.fn(),
		completeSetupAccounts: jest.fn(),
	} ),
} ) );
jest.mock( '~/utils/tracks', () => ( {
	recordRfwEvent: jest.fn(),
} ) );
jest.mock( '~/components/wpcom-account-card', () => () => (
	<div>WordPress.com row</div>
) );
jest.mock( '~/components/reddit-combo-account-card', () => () => (
	<div>Reddit row</div>
) );

const getStepHeading = () =>
	screen.getByRole( 'heading', { level: 2, name: 'Set up your accounts' } );

describe( 'SetupAccounts', () => {
	beforeEach( () => {
		useJetpackAccount.mockReturnValue( { jetpack: { active: 'no' } } );
		useRedditAccount.mockReturnValue( {
			isConnected: false,
			hasFinishedResolution: true,
		} );
	} );

	it( 'opens with the step heading and lists both accounts in one untitled card', () => {
		render( <SetupAccounts /> );

		expect( getStepHeading() ).toBeInTheDocument();
		expect(
			screen.getByText(
				'Connect the accounts required to use Reddit for WooCommerce.'
			)
		).toBeInTheDocument();
		expect( screen.getByText( 'WordPress.com row' ) ).toBeInTheDocument();
		expect( screen.getByText( 'Reddit row' ) ).toBeInTheDocument();
		// The step heading is the only one: the card around the rows has no title.
		expect( screen.getAllByRole( 'heading' ) ).toHaveLength( 1 );
	} );

	it( 'keeps the step heading while the accounts are loading', () => {
		useJetpackAccount.mockReturnValue( { jetpack: undefined } );

		render( <SetupAccounts /> );

		expect( getStepHeading() ).toBeInTheDocument();
		expect(
			screen.getByRole( 'status', { name: 'Loading…' } )
		).toBeInTheDocument();
		expect(
			screen.queryByText( 'WordPress.com row' )
		).not.toBeInTheDocument();
		expect(
			screen.queryByRole( 'button', { name: 'Continue' } )
		).not.toBeInTheDocument();
	} );
} );
