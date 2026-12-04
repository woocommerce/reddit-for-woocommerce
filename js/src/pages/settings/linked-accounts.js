/**
 * External dependencies
 */
import { __, sprintf } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import { Badge, Text } from '@wordpress/ui';

/**
 * Internal dependencies
 */
import useRedditAccount from '~/hooks/useRedditAccount';
import useRedditAccountConfig from '~/hooks/useRedditAccountConfig';
import AppButton from '~/components/app-button';
import redditLogoURL from '~/images/logo/reddit.svg';
import SettingsCard from './settings-card';
import DisconnectModal, { REDDIT_ACCOUNT } from './disconnect-modal';

/**
 * Clicking on the button to disconnect the Reddit account.
 *
 * @event rfw_disconnect_reddit_account_button_click
 */

/**
 * Settings card showing the connected Reddit account, with a link to disconnect it.
 *
 * @fires rfw_disconnect_reddit_account_button_click When the user clicks on the button to disconnect the Reddit account.
 */
export default function LinkedAccounts() {
	const { email } = useRedditAccount();
	const {
		business_name: businessName,
		ad_account_id: adsAccountId,
		ad_account_name: adsAccountName,
		pixel_id: pixelId,
	} = useRedditAccountConfig();
	const [ openedModal, setOpenedModal ] = useState( null );
	const openDisconnectRedditAccountModal = () =>
		setOpenedModal( REDDIT_ACCOUNT );
	const dismissModal = () => setOpenedModal( null );

	const handleDisconnected = () => {
		// Reload WC admin page to update the `rfwData` initiated from the static script.
		window.location.reload();
	};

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
		<SettingsCard
			className="rfw-linked-accounts"
			title={ __( 'Manage Reddit connection', 'reddit-for-woocommerce' ) }
		>
			{ openedModal && (
				<DisconnectModal
					onRequestClose={ dismissModal }
					onDisconnected={ handleDisconnected }
					disconnectTarget={ openedModal }
				/>
			) }

			<SettingsCard.Description>
				{ __(
					'See your currently connected account or disconnect.',
					'reddit-for-woocommerce'
				) }
			</SettingsCard.Description>

			<div className="rfw-linked-accounts__account">
				<img
					className="rfw-linked-accounts__logo"
					src={ redditLogoURL }
					alt=""
					width="40"
					height="40"
				/>
				<div className="rfw-linked-accounts__details">
					<Text
						render={ <p /> }
						className="rfw-settings-card__row-title"
					>
						{ __( 'Reddit', 'reddit-for-woocommerce' ) }
					</Text>
					{ details.map( ( detail ) => (
						<Text render={ <p /> } key={ detail }>
							{ detail }
						</Text>
					) ) }
					<AppButton
						className="rfw-linked-accounts__disconnect"
						variant="link"
						isDestructive
						onClick={ openDisconnectRedditAccountModal }
						eventName="rfw_disconnect_reddit_account_button_click"
					>
						{ __(
							'Disconnect Reddit account',
							'reddit-for-woocommerce'
						) }
					</AppButton>
				</div>
				<Badge intent="stable">
					{ __( 'Connected', 'reddit-for-woocommerce' ) }
				</Badge>
			</div>
		</SettingsCard>
	);
}
