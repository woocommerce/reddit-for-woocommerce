/**
 * External dependencies
 */
import { useEffect } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { decodeEntities } from '@wordpress/html-entities';
import { getSetting } from '@woocommerce/settings'; // eslint-disable-line import/no-unresolved
// The above is an unpublished package, delivered with WC, we use Dependency Extraction Webpack Plugin to import it.
// See https://github.com/woocommerce/woocommerce-admin/issues/7781

/**
 * Sets the browser tab title of a main page, in the format the wc-admin header uses,
 * e.g. "Settings ‹ Reddit for WooCommerce ‹ Marketing ‹ WooCommerce ‹ My Store — WooCommerce".
 *
 * The wc-admin header sets the title on the other wc-admin pages. The main pages turn
 * that header off, so they set it here.
 *
 * @param {string} [sectionTitle] Title of the current page. Nothing is set without it.
 */
const useDocumentTitle = ( sectionTitle ) => {
	useEffect( () => {
		if ( ! sectionTitle ) {
			return;
		}

		const woocommerceTranslation =
			getSetting( 'admin' )?.woocommerceTranslation ||
			__( 'WooCommerce', 'reddit-for-woocommerce' );
		const sections = [
			sectionTitle,
			__( 'Reddit for WooCommerce', 'reddit-for-woocommerce' ),
			__( 'Marketing', 'reddit-for-woocommerce' ),
			woocommerceTranslation,
		];

		// The wc-admin header's own title format, in the `woocommerce` text domain, so the
		// tab title keeps WooCommerce's translation of it (its translated name, direction
		// marks). The wc-admin app script loads that translation on every wc-admin page.
		document.title = decodeEntities(
			sprintf(
				// translators: 1: the current page, from the most specific to the least, separated by "‹". 2: the site title.
				__( '%1$s &lsaquo; %2$s &#8212; WooCommerce', 'woocommerce' ), // eslint-disable-line @wordpress/i18n-text-domain
				sections.join( ' &lsaquo; ' ),
				getSetting( 'siteTitle', '' )
			)
		);
	}, [ sectionTitle ] );
};

export default useDocumentTitle;
