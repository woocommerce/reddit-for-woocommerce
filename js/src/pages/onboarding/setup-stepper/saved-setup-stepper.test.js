/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { screen, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

/**
 * Internal dependencies
 */
import SavedSetupStepper from './saved-setup-stepper';

jest.mock( '~/hooks/useAdminUrl', () => () => 'https://example.com/wp-admin/' );
jest.mock( '~/components/help-icon-button', () => () => null );
jest.mock( '~/utils/tracks', () => ( {
	recordStepperChangeEvent: jest.fn(),
} ) );
jest.mock( './setup-accounts', () => ( { onContinue } ) => (
	<button onClick={ onContinue }>Accounts step</button>
) );
jest.mock( './setup-paid-ads', () => () => <div>Campaign step</div> );

const getStepButton = ( name ) =>
	screen.queryByRole( 'button', { name: new RegExp( name ) } );

describe( 'SavedSetupStepper', () => {
	it( 'starts on the accounts step when there is no saved step', () => {
		render( <SavedSetupStepper /> );

		expect(
			screen.getByRole( 'button', { name: 'Accounts step' } )
		).toBeInTheDocument();
		expect( getStepButton( 'Set up your accounts' ) ).toBeNull();
		expect( getStepButton( 'Create your campaign' ) ).toBeNull();
	} );

	it( 'moves to the campaign step when the accounts step continues', async () => {
		render( <SavedSetupStepper savedStep="1" /> );

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Accounts step' } )
		);

		expect( screen.getByText( 'Campaign step' ) ).toBeInTheDocument();
	} );

	it( 'goes back to the accounts step from the sidebar, and not forward', async () => {
		render( <SavedSetupStepper savedStep="2" /> );

		expect( screen.getByText( 'Campaign step' ) ).toBeInTheDocument();
		expect( getStepButton( 'Create your campaign' ) ).toBeNull();

		await userEvent.click( getStepButton( 'Set up your accounts' ) );

		expect(
			screen.getByRole( 'button', { name: 'Accounts step' } )
		).toBeInTheDocument();
		expect( getStepButton( 'Create your campaign' ) ).toBeNull();
	} );
} );
