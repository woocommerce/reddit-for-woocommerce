/**
 * External dependencies
 */
import { __ } from '@wordpress/i18n';
import { noop } from 'lodash';
import { getQuery } from '@woocommerce/navigation';
import { useEffect, useState } from '@wordpress/element';
import { Card, Stack } from '@wordpress/ui';

/**
 * Internal dependencies
 */
import AppButton from '~/components/app-button';
import AppSpinner from '~/components/app-spinner';
import OnboardingModal from '~/components/onboarding-modal';
import useJetpackAccount from '~/hooks/useJetpackAccount';
import useRedditAccount from '~/hooks/useRedditAccount';
import WPComAccountCard from '~/components/wpcom-account-card';
import RedditComboAccountCard from '~/components/reddit-combo-account-card';
import useRedditAdsAccount from '~/hooks/useRedditAdsAccount';
import useRedditBusinessAccount from '~/hooks/useRedditBusinessAccount';
import useRedditPixelId from '~/hooks/useRedditPixelId';
import { useAppDispatch } from '~/data';
import useRedditAccountConfig from '~/hooks/useRedditAccountConfig';
import './index.scss';

/**
 * Clicking on the "Continue" button to complete the onboarding process.
 *
 * @event rfw_onboarding_completed
 */

/**
 * Renders the onboarding setup accounts step.
 *
 * @fires rfw_onboarding_completed When the user clicks on the "Continue" button to complete the onboarding process.
 */
const SetupAccounts = ( props ) => {
	const { onContinue = noop } = props;
	const { products_token: productsTokenParam } = getQuery();
	const { jetpack } = useJetpackAccount();
	const { updateSettings, completeSetupAccounts } = useAppDispatch();
	const { hasConnection: hasBusinessConnection } = useRedditBusinessAccount();
	const { hasConnection: hasAdsConnection } = useRedditAdsAccount();
	const { hasConnection: hasPixelIdConnection } = useRedditPixelId();
	const [ isSubmitting, setSubmitting ] = useState( false );
	const { catalog_id: catalogId, hasFinishedResolution } =
		useRedditAccountConfig();
	const {
		isConnected: isRedditConnected,
		hasFinishedResolution: hasResolvedRedditAccount,
	} = useRedditAccount();

	const isCatalogCreated = catalogId && hasFinishedResolution;

	/**
	 * When jetpack is loading, or when Reddit account is loading,
	 *  we display the AppSpinner.
	 *
	 * The account loading is in sequential manner, one after another.
	 * @todo add reddit account loading state when available.
	 */
	const isLoadingJetpack = ! jetpack;
	const isJetpackActive = jetpack?.active === 'yes';

	const isContinueButtonDisabled =
		! isJetpackActive ||
		! isRedditConnected ||
		! hasBusinessConnection ||
		! hasAdsConnection ||
		! hasPixelIdConnection ||
		! isCatalogCreated;

	useEffect( () => {
		if ( ! productsTokenParam ) {
			return;
		}

		( async () => {
			await updateSettings( { productsToken: productsTokenParam } );
		} )();
	}, [ productsTokenParam, updateSettings ] );

	const intro = (
		<OnboardingModal.Intro
			title={ __( 'Set up your accounts', 'reddit-for-woocommerce' ) }
			description={ __(
				'Connect the accounts required to use Reddit for WooCommerce.',
				'reddit-for-woocommerce'
			) }
		/>
	);

	if ( isLoadingJetpack || ! hasResolvedRedditAccount ) {
		return (
			<OnboardingModal.Content>
				{ intro }
				<AppSpinner />
			</OnboardingModal.Content>
		);
	}

	const handleOnClick = async () => {
		setSubmitting( true );
		completeSetupAccounts()
			.then( () => {
				onContinue();
			} )
			.catch( () => {
				setSubmitting( false );
			} );
	};

	return (
		<>
			<OnboardingModal.Content>
				{ intro }
				<Card.Root className="rfw-setup-accounts">
					<Card.Content
						render={ <Stack direction="column" gap="xl" /> }
					>
						<WPComAccountCard jetpack={ jetpack } />
						<RedditComboAccountCard
							disabled={ ! isJetpackActive }
						/>
					</Card.Content>
				</Card.Root>
			</OnboardingModal.Content>

			<OnboardingModal.Footer>
				<AppButton
					isPrimary
					disabled={ isContinueButtonDisabled }
					loading={ isSubmitting }
					text={ __( 'Continue', 'reddit-for-woocommerce' ) }
					eventName="rfw_onboarding_completed"
					onClick={ handleOnClick }
				/>
			</OnboardingModal.Footer>
		</>
	);
};

export default SetupAccounts;
