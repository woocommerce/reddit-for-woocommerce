/**
 * Internal dependencies
 */
import reducer from './reducer';
import TYPES from './action-types';

describe( 'reducer', () => {
	describe( 'DISCONNECT_ACCOUNTS_REDDIT', () => {
		it( 'resets the setup to the first step, as the server does on disconnect', () => {
			const state = {
				setup: {
					status: 'connected',
					step: 'paid_ads',
					isCurrencySupported: true,
				},
				accounts: { reddit: { status: 'connected' } },
			};

			const newState = reducer( state, {
				type: TYPES.DISCONNECT_ACCOUNTS_REDDIT,
			} );

			expect( newState.accounts.reddit ).toBeNull();
			expect( newState.setup ).toEqual( {
				status: 'incomplete',
				step: 'accounts',
				isCurrencySupported: true,
			} );
		} );
	} );
} );
