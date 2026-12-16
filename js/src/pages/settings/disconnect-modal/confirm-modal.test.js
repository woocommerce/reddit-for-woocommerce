/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

/**
 * Internal dependencies
 */
import ConfirmModal from './confirm-modal';

jest.mock( '~/utils/tracks', () => ( { recordRfwEvent: jest.fn() } ) );
jest.mock( '~/data', () => ( { useAppDispatch: () => ( {} ) } ) );

describe( 'ConfirmModal', () => {
	it( 'only disconnects after the merchant ticks the confirmation', async () => {
		const disconnectAction = jest.fn().mockResolvedValue();
		const onDisconnected = jest.fn();

		render(
			<ConfirmModal
				disconnectAction={ disconnectAction }
				onDisconnected={ onDisconnected }
				onRequestClose={ jest.fn() }
			/>
		);

		const button = screen.getByRole( 'button', {
			name: 'Disconnect Reddit account',
		} );
		const checkbox = screen.getByRole( 'checkbox', {
			name: "I understand this can't be undone.",
		} );

		expect( button ).toBeDisabled();

		await userEvent.click( checkbox );
		expect( button ).toBeEnabled();

		await userEvent.click( checkbox );
		expect( button ).toBeDisabled();

		await userEvent.click( checkbox );
		await userEvent.click( button );

		expect( disconnectAction ).toHaveBeenCalledTimes( 1 );
		await waitFor( () =>
			expect( onDisconnected ).toHaveBeenCalledTimes( 1 )
		);
	} );
} );
