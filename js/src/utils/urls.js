/**
 * External dependencies
 */
import { getNewPath } from '@woocommerce/navigation';

export const pagePaths = {
	getStarted: '/reddit/start',
	onboarding: '/reddit/setup',
	settings: '/reddit/settings',
	dashboard: '/reddit/dashboard',
	marketingOverview: '/marketing',
};

/**
 * Returns the URL for the campaign create page.
 *
 * @return {string} The campaign create page URL.
 */
export const getCampaignCreateUrl = () => {
	return 'https://ads.reddit.com/create';
};

/**
 * Generates the URL for the "Get Started" page.
 *
 * @return {string} The constructed URL for the Get Started page.
 */
export const getGetStartedUrl = () => {
	return getNewPath( null, pagePaths.getStarted, null );
};

/**
 * Returns the onboarding URL by generating a new path using the onboarding page path.
 *
 * @return {string} The generated onboarding URL.
 */
export const getOnboardingUrl = () => {
	return getNewPath( null, pagePaths.onboarding, null );
};

/**
 * Generates the dashboard URL with optional query parameters.
 *
 * @param {Object|null} query - Optional query parameters to append to the URL.
 * @return {string} The constructed dashboard URL.
 */
export const getDashboardUrl = ( query = null ) => {
	return getNewPath( query, pagePaths.dashboard, null );
};

/**
 * Returns the URL path for the settings page.
 *
 * @return {string} The constructed settings page URL.
 */
export const getSettingsUrl = () => {
	return getNewPath( null, pagePaths.settings, null );
};

/**
 * Returns the URL path for the WooCommerce Marketing > Overview page.
 *
 * @return {string} The constructed Marketing overview page URL.
 */
export const getMarketingOverviewUrl = () => {
	return getNewPath( null, pagePaths.marketingOverview, null );
};
