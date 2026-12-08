/**
 * Add to cart click tracking, driven through real DOM events and the real
 * consent check. Only the outgoing pixel and Conversions API calls are mocked.
 */
/**
 * Internal dependencies
 */
import { RedditEvent } from './pixel/events';

jest.mock( './constants', () => ( {
	TRACKING_DATA_VAR: {
		is_pixel_enabled: true,
		is_conversion_enabled: true,
		event_id_el_name: 'reddit_event_id',
	},
} ) );
jest.mock( './pixel/utils', () => ( {
	singleAddToCartClick: jest.fn(),
	addToCartClick: jest.fn(),
	sendPixelEvent: jest.fn(),
	retrievedVariation: jest.fn(),
} ) );
jest.mock( './conversions/utils', () => ( { sendCapiEvent: jest.fn() } ) );

describe( 'Add to cart click tracking', () => {
	const { addEventListener } = EventTarget.prototype;
	let listeners;
	let pixel;
	let capi;

	const buttons = {
		loop: () => document.querySelector( '.products > .add_to_cart_button' ),
		block: () =>
			document.querySelector(
				'[data-block-name="woocommerce/product-button"] > .add_to_cart_button'
			),
		single: () => document.querySelector( '.single_add_to_cart_button' ),
	};

	const setConsent = ( value ) => {
		window.wp_has_consent = jest.fn( () => value );
	};

	const loadPage = () => {
		jest.isolateModules( () => {
			pixel = require( './pixel/utils' );
			capi = require( './conversions/utils' );
			require( './index' );
		} );

		document.dispatchEvent(
			new Event( 'DOMContentLoaded', { bubbles: true } )
		);
	};

	beforeEach( () => {
		jest.clearAllMocks();
		listeners = [];

		// Record every listener this page load adds, so it can be removed
		// afterwards and can't fire during a later test.
		jest.spyOn(
			EventTarget.prototype,
			'addEventListener'
		).mockImplementation( function ( type, listener, options ) {
			listeners.push( [ this, type, listener, options ] );
			return addEventListener.call( this, type, listener, options );
		} );

		document.body.innerHTML = `
			<div class="products">
				<a class="add_to_cart_button" data-product_id="42">Add to cart</a>
			</div>
			<div data-block-name="woocommerce/product-button">
				<a class="add_to_cart_button" data-product_id="43">Add to cart</a>
			</div>
			<form class="cart">
				<button type="button" class="single_add_to_cart_button">Add to cart</button>
			</form>
		`;
	} );

	afterEach( () => {
		jest.restoreAllMocks();
		listeners.forEach( ( [ target, type, listener, options ] ) =>
			target.removeEventListener( type, listener, options )
		);
		delete window.wp_has_consent;
		document.body.innerHTML = '';
	} );

	test( 'Sends the pixel and Conversions API events with a shared ID while consent is granted', () => {
		setConsent( true );
		loadPage();

		buttons.loop().click();

		expect( pixel.addToCartClick ).toHaveBeenCalledTimes( 1 );
		const eventId = pixel.addToCartClick.mock.calls[ 0 ][ 1 ];
		expect( capi.sendCapiEvent ).toHaveBeenCalledWith(
			RedditEvent.ADD_TO_CART,
			{
				conversionId: eventId,
				productId: '42',
				quantity: 1,
			}
		);
	} );

	test( 'Sends the quantity the loop button adds to the Conversions API', () => {
		setConsent( true );
		loadPage();

		buttons.loop().dataset.quantity = '2';
		buttons.loop().click();

		expect( capi.sendCapiEvent ).toHaveBeenCalledWith(
			RedditEvent.ADD_TO_CART,
			expect.objectContaining( { productId: '42', quantity: 2 } )
		);
	} );

	test.each( [ 'loop', 'block' ] )(
		'Tracks the %s button when no consent API is installed',
		( button ) => {
			loadPage();

			buttons[ button ]().click();

			expect( pixel.addToCartClick ).toHaveBeenCalledTimes( 1 );
			expect( capi.sendCapiEvent ).toHaveBeenCalledTimes( 1 );
		}
	);

	test.each( [ 'loop', 'block' ] )(
		'Sends nothing from the %s button after consent is withdrawn on the same page',
		( button ) => {
			setConsent( true );
			loadPage();

			setConsent( false );
			buttons[ button ]().click();

			expect( pixel.addToCartClick ).not.toHaveBeenCalled();
			expect( capi.sendCapiEvent ).not.toHaveBeenCalled();
		}
	);

	test( 'Sends nothing from the single product button after consent is withdrawn on the same page', () => {
		setConsent( true );
		loadPage();

		setConsent( false );
		buttons.single().click();

		expect( pixel.singleAddToCartClick ).not.toHaveBeenCalled();
	} );

	test( 'Tracks again once consent is granted again on the same page', () => {
		setConsent( true );
		loadPage();

		setConsent( false );
		buttons.loop().click();
		setConsent( true );
		buttons.loop().click();

		expect( pixel.addToCartClick ).toHaveBeenCalledTimes( 1 );
		expect( capi.sendCapiEvent ).toHaveBeenCalledTimes( 1 );
	} );

	test( 'Sends nothing when consent is already denied when the page loads', () => {
		setConsent( false );
		loadPage();

		buttons.loop().click();
		buttons.single().click();

		expect( pixel.addToCartClick ).not.toHaveBeenCalled();
		expect( pixel.singleAddToCartClick ).not.toHaveBeenCalled();
		expect( capi.sendCapiEvent ).not.toHaveBeenCalled();
		expect( console ).toHaveInformed();
	} );
} );
