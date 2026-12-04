/**
 * External dependencies
 */
import { __ } from '@wordpress/i18n';
import { useEffect } from '@wordpress/element';
import { getHistory, getQuery } from '@woocommerce/navigation';
import { Spinner } from '@wordpress/ui';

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
import Faqs from './faqs';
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
	// each card showing its own spinner and appearing at a different time.
	const isReady =
		isConnected &&
		hasFinishedResolution &&
		hasResolvedSettings &&
		hasResolvedAccountConfig;

	// Show onboarding success guide modal by visiting the path with a specific query `onboarding=success`.
	// For example: `/wp-admin/admin.php?page=wc-admin&path=%2Freddit%2Fsettings&onboarding=success`.
	const isOnboardingSuccessModalOpen = getQuery()?.onboarding === 'success';

	useEffect( () => {
		if ( ! isConnected && hasFinishedResolution ) {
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
				<div className="rfw-settings__cards">
					<ProductCatalog />
					<RedditAds />
					<DataSharing />
					<LinkedAccounts />
					<Faqs />
				</div>
			) : (
				<div className="rfw-settings__loading">
					<Spinner />
				</div>
			) }
		</div>
	);
};

export default Settings;
