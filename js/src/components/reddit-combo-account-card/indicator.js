/**
 * External dependencies
 */
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import AppButton from '~/components/app-button';
import ConnectedIconLabel from '~/components/connected-icon-label';
import useRedditAdsAccount from '~/hooks/useRedditAdsAccount';
import useRedditBusinessAccount from '~/hooks/useRedditBusinessAccount';
import useRedditPixelId from '~/hooks/useRedditPixelId';

/**
 * Account connection indicator.
 * Displays a busy button while the accounts are being connected, or a connected badge when they are all connected.
 * @param {Object} props Component props.
 * @param {boolean} props.isConnecting Whether the accounts are being connected.
 * @return {JSX.Element|null} Indicator component.
 */
const Indicator = ( { isConnecting } ) => {
	const { hasConnection: hasBusinessConnection } = useRedditBusinessAccount();
	const { hasConnection: hasAdsConnection } = useRedditAdsAccount();
	const { hasConnection: hasPixelIdConnection } = useRedditPixelId();

	if ( isConnecting ) {
		// Takes the place of the "Connect" button the row had before authorizing
		// with Reddit, so the row keeps showing the same busy button until it's done.
		return (
			<AppButton isSecondary loading>
				{ __( 'Connecting', 'reddit-for-woocommerce' ) }
			</AppButton>
		);
	}

	if ( hasBusinessConnection && hasAdsConnection && hasPixelIdConnection ) {
		return <ConnectedIconLabel />;
	}

	return null;
};

export default Indicator;
