/**
 * External dependencies
 */
import { __, sprintf } from '@wordpress/i18n';
import { Text } from '@wordpress/ui';

/**
 * Internal dependencies
 */
import useRedditAccountConfig from '~/hooks/useRedditAccountConfig';
import useRedditAccount from '~/hooks/useRedditAccount';
import './account-details.scss';

const AccountDetails = () => {
	const {
		business_name: businessName,
		ad_account_id: adsAccountId,
		ad_account_name: adsAccountName,
		pixel_id: pixelId,
	} = useRedditAccountConfig();
	const { email } = useRedditAccount();

	// Same strings as the Manage Reddit connection card on the Settings page.
	const details = [
		email,
		businessName &&
			sprintf(
				// translators: %s: Name of the connected Reddit business.
				__( 'Business: %s', 'reddit-for-woocommerce' ),
				businessName
			),
		adsAccountId &&
			adsAccountName &&
			sprintf(
				// translators: 1: Name of the connected Reddit ads account. 2: Its ID.
				__( 'Ads account: %1$s (%2$s)', 'reddit-for-woocommerce' ),
				adsAccountName,
				adsAccountId
			),
		pixelId &&
			sprintf(
				// translators: %s: ID of the connected Reddit pixel.
				__( 'Pixel ID: %s', 'reddit-for-woocommerce' ),
				pixelId
			),
	].filter( Boolean );

	return (
		<div className="rfw-reddit-account-details">
			{ details.map( ( detail ) => (
				<Text key={ detail } render={ <p /> }>
					{ detail }
				</Text>
			) ) }
		</div>
	);
};

export default AccountDetails;
