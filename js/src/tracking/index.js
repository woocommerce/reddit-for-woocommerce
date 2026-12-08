/* eslint no-console: 0 */

/**
 * Internal dependencies
 */
import { TRACKING_DATA_VAR } from './constants';
import {
	onSingleAddToCartClick,
	onLoopAddToCartClick,
	hasUserConsent,
	setRedditClickId,
	onSingleProductPageVisit,
	onPageVisit,
	onFoundVariation,
} from './utils';
import { singleAddToCartClick, addToCartClick } from './pixel/utils';
import { sendCapiEvent } from './conversions/utils';
import { RedditEvent } from './pixel/events';

const isPixelEnabled = TRACKING_DATA_VAR.is_pixel_enabled;
const isConversionEnabled = TRACKING_DATA_VAR.is_conversion_enabled;

/**
 * Immediately sets the ScCid cookie from the `sc_click_id` URL param,
 * but only if the user has granted marketing consent via WP Consent API.
 */
if ( hasUserConsent() ) {
	setRedditClickId();
}

document.addEventListener( 'DOMContentLoaded', () => {
	if ( ! hasUserConsent() ) {
		console.info( '[Reddit] Marketing consent denied. Tracking skipped.' );
		return;
	}

	// Consent can be withdrawn after the page loads, and not every consent
	// plugin reloads the page when it is, so check again on every click.
	onSingleAddToCartClick( ( event ) => {
		if ( ! hasUserConsent() ) {
			return;
		}

		const eventId = document.querySelector(
			`[name=${ TRACKING_DATA_VAR.event_id_el_name }]`
		)?.value;

		if ( isPixelEnabled ) {
			singleAddToCartClick( event, eventId );
		}
	} );

	onLoopAddToCartClick( ( event ) => {
		if ( ! hasUserConsent() ) {
			return;
		}

		const eventId = window.crypto.randomUUID();

		if ( isPixelEnabled ) {
			addToCartClick( event, eventId );
		}

		const data = event.currentTarget.dataset;

		if ( isConversionEnabled && data?.product_id ) {
			sendCapiEvent( RedditEvent.ADD_TO_CART, {
				conversionId: eventId,
				productId: data.product_id,
				// Catalog buttons can add more than one unit, such as a
				// product's minimum purchase quantity, so send what the
				// button adds, as the pixel event does.
				quantity: parseInt( data.quantity, 10 ) || 1,
			} );
		}
	} );

	onSingleProductPageVisit();
	onPageVisit();
} );

/**
 * Listen for changes in user consent categories via WP Consent API.
 *
 * The 'wp_listen_for_consent_change' event is dispatched when a consent category
 * is updated through wp_set_consent(). This is useful for dynamically responding
 * to a user's interaction with a cookie banner or similar interface.
 *
 * This specific implementation checks if the user has just allowed 'marketing' consent,
 * and if so, reloads the page to ensure that any tracking scripts gated behind
 * wp_has_consent('marketing') are properly executed.
 */
document.addEventListener( 'wp_listen_for_consent_change', ( e ) => {
	if ( e.detail.marketing === 'allow' ) {
		window.location.reload();
	}
} );

/**
 * Listen for WooCommerce variation selections on single product pages.
 *
 * The `found_variation` event is triggered by WooCommerce when a user selects
 * a variation on the product page. This provides the full variation object,
 * including updated price, SKU, and availability data.
 */
if ( typeof jQuery === 'function' ) {
	jQuery( document ).on(
		'found_variation',
		'form.cart',
		function ( event, variation ) {
			onFoundVariation( this, variation );
		}
	);
}
