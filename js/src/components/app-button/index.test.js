/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

/**
 * Internal dependencies
 */
import AppButton from './';

jest.mock( '~/utils/tracks', () => ( { recordRfwEvent: jest.fn() } ) );

describe( 'AppButton', () => {
	it.each( [
		[ 'children', { children: 'Continue' } ],
		[ 'the `text` prop', { text: 'Continue' } ],
	] )(
		'shows the busy state, keeps the label and ignores clicks while loading, with the label in %s',
		async ( _, props ) => {
			const onClick = jest.fn();
			render( <AppButton loading onClick={ onClick } { ...props } /> );

			const button = screen.getByRole( 'button', { name: 'Continue' } );

			expect( button ).toHaveClass( 'is-busy' );
			expect( button ).toBeDisabled();

			await userEvent.click( button );
			expect( onClick ).not.toHaveBeenCalled();
		}
	);

	it( 'is clickable and not busy when it is not loading', async () => {
		const onClick = jest.fn();
		render( <AppButton onClick={ onClick }>Continue</AppButton> );

		const button = screen.getByRole( 'button', { name: 'Continue' } );

		expect( button ).not.toHaveClass( 'is-busy' );

		await userEvent.click( button );
		expect( onClick ).toHaveBeenCalledTimes( 1 );
	} );
} );
