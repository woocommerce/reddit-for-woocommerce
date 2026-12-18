/**
 * External dependencies
 */
import { test, expect } from '@playwright/test';

/**
 * Internal dependencies
 */
import SetupPage from '../utils/pages/setup.js';
import ElementLocators from '../utils/element-locators.js';
import { businesses, connectedConfigPayload } from '../utils/mockPayloads.js';

/**
 * @type {import('../utils/pages/setup.js').default} setupPage
 */
let setupPage = null;

/**
 * @type {import('../utils/element-locators.js').default} onboardingPage
 */
let locator = null;

/**
 * @type {import('@playwright/test').Page} page
 */
let page = null;

test.describe( 'Merchant Onboarding', () => {
	test.use( { storageState: process.env.ADMINSTATE } );

	test.beforeAll( async ( { browser } ) => {
		page = await browser.newPage();
		setupPage = new SetupPage( page );
		locator = new ElementLocators( page );
	} );

	test.afterAll( async () => {
		await setupPage.closePage();
	} );

	test( 'Initial account card states', async () => {
		setupPage.goto();

		await expect( locator.getWPAccountCard() ).toBeVisible();
		await expect( locator.getWpConnectButton() ).toBeEnabled();

		await expect( locator.getRedditAccountCard() ).toBeVisible();
		await expect( locator.getRedditConnectButton() ).toBeDisabled();
	} );

	test( 'WP.com connection flow', async ( { baseURL } ) => {
		await setupPage.mockJetpackConnect( `${ baseURL }/auth_url` );
		await setupPage.goto();

		await locator.getWpConnectButton().click();
		await page.waitForLoadState( 'domcontentloaded' );
		await page.waitForURL( `${ baseURL }/auth_url` );
		expect( page.url() ).toMatch( `${ baseURL }/auth_url` );
	} );

	test( 'WP.com connected card state', async () => {
		await setupPage.mockJetpackConnected();
		await setupPage.goto();

		await expect( locator.getWpConnectedLabel() ).toBeVisible();
		await expect( locator.getRedditConnectButton() ).toBeEnabled();
	} );

	test( 'Reddit connection flow', async ( { baseURL } ) => {
		await setupPage.mockJetpackConnected();
		await setupPage.mockRedditConnect( `${ baseURL }/reddit_auth_url` );
		await setupPage.goto();

		await locator.getRedditConnectButton().click();
		await page.waitForLoadState( 'domcontentloaded' );
		await page.waitForURL( `${ baseURL }/reddit_auth_url` );
		expect( page.url() ).toMatch( `${ baseURL }/reddit_auth_url` );
	} );

	test( 'Opens Reddit registration from the no-business notice', async () => {
		const registrationUrl = 'https://accounts.reddit.com/adsregister';
		await page
			.context()
			.route(
				registrationUrl,
				( route ) => route.fulfill( { body: 'Reddit registration' } ),
				{ times: 1 }
			);
		await setupPage.mockJetpackConnected();
		await setupPage.mockRedditConnection( { status: 'connected' } );
		await setupPage.mockRedditAccount( {} );
		await setupPage.mockRedditBusiness( [] );
		await setupPage.mockRedditAdAccounts( [] );
		await setupPage.mockRedditPixels( [] );
		await setupPage.goto();

		const createBusinessLink = locator.getCreateBusinessLink();
		await expect( createBusinessLink ).toHaveAttribute(
			'href',
			registrationUrl
		);
		const newPagePromise = page.waitForEvent( 'popup' );
		await createBusinessLink.click();
		const newPage = await newPagePromise;
		await expect( newPage ).toHaveURL( registrationUrl );
		await newPage.close();
	} );

	test( 'Shows a busy button alongside the email while connecting a Reddit business', async () => {
		const email = 'merchant@example.com';
		await setupPage.mockJetpackConnected();
		await setupPage.mockRedditConnection( { status: 'connected', email } );
		await setupPage.mockOnboardingSetup( {
			status: 'incomplete',
			step: 'accounts',
		} );
		await setupPage.mockRedditAccount( {} );
		await setupPage.mockRedditBusiness( businesses.slice( 0, 1 ) );
		await setupPage.mockRedditAdAccounts( [] );
		await setupPage.mockRedditPixels( [] );
		const connection = setupPage.withFulfillDeferred();
		await connection.fulfillRequest(
			/\/wc\/rfw\/reddit\/config\b/,
			connectedConfigPayload,
			200,
			[ 'POST' ]
		);

		try {
			await setupPage.goto();
			const redditCard = locator.getRedditAccountCard();
			await expect(
				redditCard.getByRole( 'button', { name: 'Connecting' } )
			).toBeDisabled();
			await expect( redditCard.getByText( email ) ).toBeVisible();
			await expect(
				redditCard.getByText( 'Connecting business account…' )
			).toHaveCount( 0 );
		} finally {
			connection.continueFulfill();
		}
		await expect( locator.getRedditConnectedLabel() ).toBeVisible();
	} );

	test( 'Reddit connected card state', async () => {
		await setupPage.mockJetpackConnected();
		await setupPage.mockRedditConnection( { status: 'connected' } );
		await setupPage.mockOnboardingSetup( {
			status: 'connected',
			step: 'accounts',
		} );
		await setupPage.mockRedditBusiness();
		await setupPage.mockRedditAdAccounts();
		await setupPage.mockRedditPixels();
		await setupPage.mockRedditAccount();
		await setupPage.goto();

		await expect( locator.getRedditConnectedLabel() ).toBeVisible();
	} );

	test( 'Reddit card details', async () => {
		await setupPage.mockJetpackConnected();
		await setupPage.mockRedditConnection( { status: 'connected' } );
		await setupPage.mockOnboardingSetup( {
			status: 'connected',
			step: 'accounts',
		} );
		await setupPage.mockRedditBusiness();
		await setupPage.mockRedditAdAccounts();
		await setupPage.mockRedditPixels();
		await setupPage.mockRedditAccount();
		setupPage.goto();

		await expect( locator.getRedditAccountCard() ).toContainText(
			'Business: R4W Business'
		);
		await expect( locator.getRedditAccountCard() ).toContainText(
			'Ads account: R4W Ad Account (ad-account-def123)'
		);
		await expect( locator.getRedditAccountCard() ).toContainText(
			'Pixel ID: pixel-def123'
		);
		await expect( locator.getRedditConnectedLabel() ).toBeVisible();
	} );

	test( 'Reddit card edit state on a narrow screen', async () => {
		await page.setViewportSize( { width: 320, height: 720 } );
		await setupPage.mockJetpackConnected();
		await setupPage.mockRedditBusiness();
		await setupPage.mockRedditAdAccounts();
		await setupPage.mockRedditPixels();
		await setupPage.mockRedditConnection( { status: 'connected' } );
		await setupPage.mockOnboardingSetup( {
			status: 'connected',
			step: 'accounts',
		} );
		await setupPage.mockRedditAccount();
		setupPage.goto();

		await locator.getRedditCardEditButton().click();
		await expect(
			locator.getConnectToDifferentBusinessButton()
		).toBeVisible();
		await expect( locator.getRedditCardCancelButton() ).toBeInViewport( {
			ratio: 1,
		} );
		await expect(
			page.getByRole( 'button', {
				name: 'Or, connect to a different Reddit account',
			} )
		).toBeInViewport( { ratio: 1 } );
		await expect( locator.getRedditCardEditButton() ).not.toBeVisible();
		await expect( locator.getRedditBusinessCard() ).toBeVisible();
		await expect( locator.getRedditAdsAccountCard() ).toBeVisible();

		await locator.getRedditCardCancelButton().click();
		await expect( locator.getRedditCardEditButton() ).toBeVisible();
	} );
} );
