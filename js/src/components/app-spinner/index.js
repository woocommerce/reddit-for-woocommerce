/**
 * External dependencies
 */
import { __ } from '@wordpress/i18n';
import { Spinner, Stack } from '@wordpress/ui';

/**
 * Internal dependencies
 */
import './index.scss';

/**
 * Display a centered spinner.
 */
const AppSpinner = () => {
	return (
		<Stack
			className="rfw-app-spinner"
			justify="center"
			role="status"
			aria-label={ __( 'Loading…', 'reddit-for-woocommerce' ) }
		>
			<Spinner />
		</Stack>
	);
};

export default AppSpinner;
