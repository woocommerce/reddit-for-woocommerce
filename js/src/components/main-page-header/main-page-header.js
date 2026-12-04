/**
 * External dependencies
 */
import { __ } from '@wordpress/i18n';
import { Page } from '@wordpress/admin-ui';

/**
 * Internal dependencies
 */
import useDocumentTitle from './useDocumentTitle';
import './index.scss';

/**
 * Page header from the WordPress Design System, with the plugin name as the page
 * heading. Render it first on each main page.
 *
 * Only the header of the `@wordpress/admin-ui` `Page` is used. The page content stays
 * outside of it, inside the wc-admin layout. The pages that render it turn off the
 * wc-admin header (see `js/src/index.js`), so this is the only page header, and it
 * sets the browser tab title that the wc-admin header would otherwise set.
 *
 * @param {Object} props React props.
 * @param {string} props.sectionTitle Title of the current page, used in the browser tab title.
 */
const MainPageHeader = ( { sectionTitle } ) => {
	useDocumentTitle( sectionTitle );

	return (
		<Page
			className="rfw-main-page-header"
			title={ __( 'Reddit', 'reddit-for-woocommerce' ) }
			showSidebarToggle={ false }
		/>
	);
};

export default MainPageHeader;
