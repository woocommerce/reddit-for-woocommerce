/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { screen, render, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

/**
 * Internal dependencies
 */
import FaqsCard from './index';
import { recordRfwEvent } from '~/utils/tracks';

jest.mock( '~/utils/tracks', () => ( {
	recordRfwEvent: jest.fn(),
} ) );

const QUESTION = 'How should I set budget and pacing at launch?';

describe( 'FaqsCard', () => {
	beforeEach( () => {
		jest.clearAllMocks();
	} );

	it( 'is collapsed by default', () => {
		render( <FaqsCard /> );

		// The heading must wrap the toggle button: a heading inside a button is
		// presentational to assistive tech, which jsdom does not model.
		const heading = screen.getByRole( 'heading', {
			level: 2,
			name: 'Frequently asked questions',
		} );
		expect( within( heading ).getByRole( 'button' ) ).toHaveAttribute(
			'aria-expanded',
			'false'
		);
		expect(
			screen.queryByRole( 'button', { name: QUESTION } )
		).not.toBeInTheDocument();
	} );

	it( 'records the onboarding FAQ event when a question is expanded and collapsed', async () => {
		const user = userEvent.setup();
		render( <FaqsCard /> );

		await user.click(
			screen.getByRole( 'button', {
				name: /Frequently asked questions/,
			} )
		);
		const question = screen.getByRole( 'button', { name: QUESTION } );

		await user.click( question );
		expect( recordRfwEvent ).toHaveBeenLastCalledWith(
			'rfw_setup_ads_faq',
			{
				id: 'how-should-i-set-budget-and-pacing-at-launch',
				action: 'expand',
				context: 'setup-ads',
			}
		);

		await user.click( question );
		expect( recordRfwEvent ).toHaveBeenLastCalledWith(
			'rfw_setup_ads_faq',
			{
				id: 'how-should-i-set-budget-and-pacing-at-launch',
				action: 'collapse',
				context: 'setup-ads',
			}
		);
		expect( recordRfwEvent ).toHaveBeenCalledTimes( 2 );
	} );
} );
