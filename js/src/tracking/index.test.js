/**
 * Internal dependencies
 */
import { onFoundVariation } from './utils';

jest.mock( './constants', () => ( { TRACKING_DATA_VAR: {} } ) );
jest.mock( './utils', () => ( {
	onSingleAddToCartClick: jest.fn(),
	onLoopAddToCartClick: jest.fn(),
	hasUserConsent: jest.fn( () => false ),
	setRedditClickId: jest.fn(),
	onSingleProductPageVisit: jest.fn(),
	onPageVisit: jest.fn(),
	onFoundVariation: jest.fn(),
} ) );
jest.mock( './pixel/utils', () => ( {
	singleAddToCartClick: jest.fn(),
	addToCartClick: jest.fn(),
} ) );
jest.mock( './conversions/utils', () => ( { sendCapiEvent: jest.fn() } ) );

describe( 'found_variation listener', () => {
	afterEach( () => {
		delete window.jQuery;
	} );

	test( 'Passes the variation form and the variation to onFoundVariation', () => {
		const on = jest.fn();
		window.jQuery = jest.fn( () => ( { on } ) );

		jest.isolateModules( () => {
			require( './index' );
		} );

		expect( on ).toHaveBeenCalledWith(
			'found_variation',
			'form.cart',
			expect.any( Function )
		);

		const handler = on.mock.calls[ 0 ][ 2 ];
		const form = document.createElement( 'form' );
		const variation = { variation_id: 11, display_price: 25 };

		handler.call( form, {}, variation );

		expect( onFoundVariation ).toHaveBeenCalledWith( form, variation );
	} );
} );

describe( 'Add to cart click handlers', () => {
	let utils;
	let pixel;
	let capi;
	let consent;

	const clickLoopButton = () => {
		const button = document.createElement( 'a' );
		button.dataset.product_id = '42';

		utils.onLoopAddToCartClick.mock.calls[ 0 ][ 0 ]( {
			currentTarget: button,
		} );
	};

	const clickSingleButton = () => {
		utils.onSingleAddToCartClick.mock.calls[ 0 ][ 0 ]( {
			target: document.createElement( 'button' ),
		} );
	};

	beforeEach( () => {
		consent = true;
		jest.clearAllMocks();

		// Capture this module's own DOMContentLoaded handler, so listeners left
		// on the document by earlier tests don't run.
		const addEventListener = jest.spyOn( document, 'addEventListener' );

		jest.isolateModules( () => {
			const constants = require( './constants' );
			constants.TRACKING_DATA_VAR.is_pixel_enabled = true;
			constants.TRACKING_DATA_VAR.is_conversion_enabled = true;

			utils = require( './utils' );
			utils.hasUserConsent.mockImplementation( () => consent );
			pixel = require( './pixel/utils' );
			capi = require( './conversions/utils' );

			require( './index' );
		} );

		const onReady = addEventListener.mock.calls.find(
			( [ type ] ) => type === 'DOMContentLoaded'
		)[ 1 ];
		addEventListener.mockRestore();

		onReady();
	} );

	test( 'Sends the loop add to cart event while consent is granted', () => {
		clickLoopButton();

		expect( pixel.addToCartClick ).toHaveBeenCalledTimes( 1 );
		expect( capi.sendCapiEvent ).toHaveBeenCalledTimes( 1 );
	} );

	test( 'Sends nothing from a loop button after consent is withdrawn on the same page', () => {
		consent = false;

		clickLoopButton();

		expect( pixel.addToCartClick ).not.toHaveBeenCalled();
		expect( capi.sendCapiEvent ).not.toHaveBeenCalled();
	} );

	test( 'Sends nothing from the single product button after consent is withdrawn on the same page', () => {
		consent = false;

		clickSingleButton();

		expect( pixel.singleAddToCartClick ).not.toHaveBeenCalled();
	} );

	test( 'Tracks again once consent is granted again on the same page', () => {
		consent = false;
		clickLoopButton();
		clickSingleButton();

		consent = true;
		clickLoopButton();
		clickSingleButton();

		expect( pixel.addToCartClick ).toHaveBeenCalledTimes( 1 );
		expect( capi.sendCapiEvent ).toHaveBeenCalledTimes( 1 );
		expect( pixel.singleAddToCartClick ).toHaveBeenCalledTimes( 1 );
	} );
} );
