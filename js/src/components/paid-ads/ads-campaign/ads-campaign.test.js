/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { screen, render } from '@testing-library/react';

/**
 * Internal dependencies
 */
import AdsCampaign from './ads-campaign';

jest.mock( '~/components/adaptive-form', () => ( {
	useAdaptiveFormContext: () => ( {} ),
} ) );
jest.mock( '~/hooks/useRedditAccountConfig', () => () => ( {
	catalog_id: 'catalog-123',
	hasFinishedResolution: true,
} ) );
jest.mock( '../budget-section', () => () => <div>Budget card</div> );
jest.mock( '~/components/faqs-card', () => () => <div>FAQ card</div> );
jest.mock(
	'~/pages/settings/product-catalog/catalog-role-notice',
	() => () => null
);

describe( 'AdsCampaign', () => {
	it( 'opens with the step heading and shows the intro once, outside the ad campaign card', () => {
		render( <AdsCampaign /> );

		expect(
			screen.getByRole( 'heading', {
				level: 2,
				name: 'Create a campaign to advertise your products',
			} )
		).toBeInTheDocument();
		expect(
			screen.getByRole( 'heading', { name: 'Ad campaign' } )
		).toBeInTheDocument();
		// `getByText` fails on more than one match, so this also checks the card
		// doesn't repeat the intro.
		expect(
			screen.getByText( /^You're ready to launch a Reddit Ads campaign/ )
		).toHaveClass( 'rfw-onboarding-modal__intro-description' );
	} );
} );
