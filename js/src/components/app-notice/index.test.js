/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { speak } from '@wordpress/a11y';

/**
 * Internal dependencies
 */
import AppNotice from './';

jest.mock( '@wordpress/a11y', () => ( { speak: jest.fn() } ) );

describe( 'AppNotice', () => {
	beforeEach( () => {
		speak.mockClear();
	} );

	it( 'announces its message, without the actions, when it appears', () => {
		render(
			<AppNotice intent="warning" actions={ <button>Create</button> }>
				No <strong>catalog</strong> yet.
			</AppNotice>
		);

		expect(
			screen.getByRole( 'button', { name: 'Create' } )
		).toBeInTheDocument();
		expect( speak ).toHaveBeenCalledTimes( 1 );
		expect( speak ).toHaveBeenCalledWith( 'No catalog yet.', 'polite' );
	} );

	it( 'announces again only when the message changes', () => {
		const { rerender } = render(
			<AppNotice intent="warning">First message.</AppNotice>
		);

		rerender( <AppNotice intent="warning">First message.</AppNotice> );
		expect( speak ).toHaveBeenCalledTimes( 1 );

		rerender( <AppNotice intent="warning">Second message.</AppNotice> );
		expect( speak ).toHaveBeenCalledTimes( 2 );
		expect( speak ).toHaveBeenLastCalledWith( 'Second message.', 'polite' );
	} );
} );
