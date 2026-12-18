/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { screen, render, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

/**
 * Internal dependencies
 */
import OnboardingModal from './index';

const renderModal = ( props = {} ) =>
	render(
		<OnboardingModal
			title="Set up Reddit"
			currentStep="2"
			onRequestClose={ jest.fn() }
			steps={ [
				{
					key: '1',
					label: 'Set up your accounts',
					isCompleted: true,
					onClick: jest.fn(),
				},
				{ key: '2', label: 'Create a campaign' },
			] }
			{ ...props }
		>
			<OnboardingModal.Content>Step content</OnboardingModal.Content>
			<OnboardingModal.Footer>
				<button>Complete setup</button>
			</OnboardingModal.Footer>
		</OnboardingModal>
	);

describe( 'OnboardingModal', () => {
	it( 'labels the dialog with the sidebar title and renders the current step', () => {
		renderModal();

		expect(
			screen.getByRole( 'dialog', { name: 'Set up Reddit' } )
		).toBeInTheDocument();
		expect( screen.getByText( 'Step content' ) ).toBeInTheDocument();
		expect(
			screen.getByRole( 'button', { name: 'Complete setup' } )
		).toBeInTheDocument();
	} );

	it( 'marks the current step and the completed steps in the sidebar', () => {
		renderModal();

		const steps = within(
			screen.getByRole( 'navigation', { name: 'Set up Reddit' } )
		).getAllByRole( 'listitem' );

		expect( steps[ 0 ] ).not.toHaveAttribute( 'aria-current' );
		expect( steps[ 0 ] ).toHaveTextContent( '(completed)' );
		expect( steps[ 1 ] ).toHaveAttribute( 'aria-current', 'step' );
		expect( steps[ 1 ] ).not.toHaveTextContent( '(completed)' );
	} );

	it( 'renders only the steps with an onClick handler as buttons', async () => {
		const onClick = jest.fn();
		renderModal( {
			steps: [
				{
					key: '1',
					label: 'Set up your accounts',
					isCompleted: true,
					onClick,
				},
				{ key: '2', label: 'Create a campaign' },
			],
		} );

		expect(
			screen.queryByRole( 'button', { name: /Create a campaign/ } )
		).not.toBeInTheDocument();

		await userEvent.click(
			screen.getByRole( 'button', { name: /Set up your accounts/ } )
		);

		expect( onClick ).toHaveBeenCalledWith( '1' );
	} );

	it( 'opens a step with a level 2 heading and its description', () => {
		render(
			<OnboardingModal
				title="Set up Reddit"
				currentStep="1"
				onRequestClose={ jest.fn() }
				steps={ [ { key: '1', label: 'Set up your accounts' } ] }
			>
				<OnboardingModal.Content>
					<OnboardingModal.Intro
						title="Set up your accounts"
						description="Connect the accounts required."
					/>
				</OnboardingModal.Content>
			</OnboardingModal>
		);

		expect(
			screen.getByRole( 'heading', {
				level: 2,
				name: 'Set up your accounts',
			} )
		).toBeInTheDocument();
		expect(
			screen.getByText( 'Connect the accounts required.' )
		).toBeInTheDocument();
	} );

	it( 'calls onRequestClose from the close button', async () => {
		const onRequestClose = jest.fn();
		renderModal( { onRequestClose } );

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Close' } )
		);

		expect( onRequestClose ).toHaveBeenCalledTimes( 1 );
	} );
} );
