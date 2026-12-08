/**
 * External dependencies
 */
import classnames from 'classnames';
import { __ } from '@wordpress/i18n';
import { Badge } from '@wordpress/ui';

/**
 * Renders a "Connected" badge for a connected account.
 *
 * @param {Object} props React props.
 * @param {string} [props.className] Additional CSS class name to be appended.
 */
const ConnectedIconLabel = ( { className } ) => {
	return (
		<Badge
			intent="stable"
			className={ classnames( 'rfw-connected-icon-label', className ) }
		>
			{ __( 'Connected', 'reddit-for-woocommerce' ) }
		</Badge>
	);
};

export default ConnectedIconLabel;
