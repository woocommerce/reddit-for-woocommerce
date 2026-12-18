/**
 * External dependencies
 */
import { __, sprintf } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import { DropdownMenu, MenuGroup, MenuItem } from '@wordpress/components';
import { moreVertical } from '@wordpress/icons';
import { Badge, Stack, Text } from '@wordpress/ui';

/**
 * Internal dependencies
 */
import useRedditAccount from '~/hooks/useRedditAccount';
import useRedditAccountConfig from '~/hooks/useRedditAccountConfig';
import useAdminUrl from '~/hooks/useAdminUrl';
import { getMarketingOverviewUrl } from '~/utils/urls';
import redditLogoURL from '~/images/logo/reddit.svg';
import TitledCard from '~/components/titled-card';
import DisconnectModal from './disconnect-modal';
import { recordRfwEvent } from '~/utils/tracks';

/**
 * Clicking on Disconnect in the Reddit connection card's actions menu.
 *
 * @event rfw_disconnect_reddit_account_button_click
 */

/**
 * Settings card showing the connected Reddit account, with an actions menu to disconnect it.
 *
 * @fires rfw_disconnect_reddit_account_button_click When the user clicks on Disconnect in the card's actions menu.
 */
export default function LinkedAccounts() {
	const { email } = useRedditAccount();
	const {
		business_name: businessName,
		ad_account_id: adsAccountId,
		ad_account_name: adsAccountName,
		pixel_id: pixelId,
	} = useRedditAccountConfig();
	const [ isModalOpen, setModalOpen ] = useState( false );
	const openDisconnectRedditAccountModal = () => {
		recordRfwEvent( 'rfw_disconnect_reddit_account_button_click' );
		setModalOpen( true );
	};
	const dismissModal = () => setModalOpen( false );

	const adminUrl = useAdminUrl();

	// There is nothing to show for Reddit once it's disconnected, so go to
	// Marketing > Overview, as closing onboarding before setup does. A full page
	// load also refreshes the `rfwData` set by the static script.
	const handleDisconnected = () => {
		window.location.href = adminUrl + getMarketingOverviewUrl();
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
		<TitledCard
			className="rfw-linked-accounts"
			title={ __( 'Manage Reddit connection', 'reddit-for-woocommerce' ) }
			actions={
				<DropdownMenu
					icon={ moreVertical }
					label={ __(
						'Reddit connection actions',
						'reddit-for-woocommerce'
					) }
					toggleProps={ { size: 'compact' } }
				>
					{ ( { onClose } ) => (
						<MenuGroup>
							<MenuItem
								isDestructive
								onClick={ () => {
									onClose();
									openDisconnectRedditAccountModal();
								} }
							>
								{ __( 'Disconnect', 'reddit-for-woocommerce' ) }
							</MenuItem>
						</MenuGroup>
					) }
				</DropdownMenu>
			}
		>
			{ isModalOpen && (
				<DisconnectModal
					onRequestClose={ dismissModal }
					onDisconnected={ handleDisconnected }
				/>
			) }

			<TitledCard.Description>
				{ __(
					'See your currently connected account or disconnect.',
					'reddit-for-woocommerce'
				) }
			</TitledCard.Description>

			<Stack align="flex-start" gap="lg">
				<img
					className="rfw-linked-accounts__logo"
					src={ redditLogoURL }
					alt=""
					width="40"
					height="40"
				/>
				<Stack
					className="rfw-linked-accounts__details"
					direction="column"
					gap="xs"
				>
					<TitledCard.RowTitle>
						{ __( 'Reddit', 'reddit-for-woocommerce' ) }
					</TitledCard.RowTitle>
					{ details.map( ( detail ) => (
						<Text render={ <p /> } key={ detail }>
							{ detail }
						</Text>
					) ) }
				</Stack>
				<Badge intent="stable">
					{ __( 'Connected', 'reddit-for-woocommerce' ) }
				</Badge>
			</Stack>
		</TitledCard>
	);
}
