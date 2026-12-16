/**
 * External dependencies
 */
import { __ } from '@wordpress/i18n';
import { useEffect, useRef } from '@wordpress/element';
import { getHistory, getQuery } from '@woocommerce/navigation';
import { Spinner, Stack } from '@wordpress/ui';

/**
 * Internal dependencies
 */
import useMenuEffect from '~/hooks/useMenuEffect';
import LinkedAccounts from './linked-accounts';
import ProductCatalog from './product-catalog';
import DataSharing from './data-sharing';
import RedditAds from './reddit-ads';
import useRedditAccount from '~/hooks/useRedditAccount';
import useRedditAccountConfig from '~/hooks/useRedditAccountConfig';
import useSettings from '~/hooks/useSettings';
import OnboardingSuccessModal from '~/components/onboarding-success-modal';
import { getOnboardingUrl } from '~/utils/urls';
import useMenuLinkUpdate from '~/hooks/useMenuLinkUpdate';
import './index.scss';
import FaqsCard from '~/components/faqs-card';
import MainPageHeader from '~/components/main-page-header';

const Settings = () => {
	// Make the component highlight SFW entry in the WC legacy menu.
	useMenuEffect();
	useMenuLinkUpdate();
	const { isConnected, hasFinishedResolution } = useRedditAccount();
	const { hasFinishedResolution: hasResolvedSettings } = useSettings();
	const { hasFinishedResolution: hasResolvedAccountConfig } =
		useRedditAccountConfig();

	// Render the cards together once everything they read has loaded, rather than
	// each card showing its own spinner and appearing at a different time. Only the
	// first load waits: a later refetch, such as the account config after creating a
	// catalog, must not unmount the cards and lose their state (e.g. a running export).
	const hasLoadedRef = useRef( false );
	if (
		hasFinishedResolution &&
		hasResolvedSettings &&
		hasResolvedAccountConfig
	) {
		hasLoadedRef.current = true;
	}
	const isReady = isConnected && hasLoadedRef.current;

	// Show onboarding success guide modal by visiting the path with a specific query `onboarding=success`.
	// For example: `/wp-admin/admin.php?page=wc-admin&path=%2Freddit%2Fsettings&onboarding=success`.
	const isOnboardingSuccessModalOpen = getQuery()?.onboarding === 'success';

	// Only a store that opens Settings without a connection goes to onboarding.
	// Disconnecting from this page clears the account too, but `LinkedAccounts`
	// then loads Marketing > Overview, and redirecting here would flash the setup
	// modal before that page loads.
	const wasConnectedRef = useRef( false );
	if ( isConnected ) {
		wasConnectedRef.current = true;
	}

	useEffect( () => {
		if (
			! isConnected &&
			hasFinishedResolution &&
			! wasConnectedRef.current
		) {
			getHistory().replace( getOnboardingUrl() );
		}
	}, [ isConnected, hasFinishedResolution ] );

	return (
		<div className="rfw-settings">
			<MainPageHeader
				sectionTitle={ __( 'Settings', 'reddit-for-woocommerce' ) }
			/>
			{ isOnboardingSuccessModalOpen && <OnboardingSuccessModal /> }

			{ isReady ? (
				<Stack
					className="rfw-settings__cards"
					direction="column"
					gap="xl"
				>
					<ProductCatalog />
					<RedditAds />
					<DataSharing />
					<LinkedAccounts />
					<FaqsCard />
				</Stack>
			) : (
				<Stack
					className="rfw-settings__loading"
					justify="center"
					role="status"
					aria-label={ __( 'Loading…', 'reddit-for-woocommerce' ) }
				>
					<Spinner />
				</Stack>
			) }
		</div>
	);
};

export default Settings;
