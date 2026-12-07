/**
 * External dependencies
 */
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import useAdminUrl from '~/hooks/useAdminUrl';
import { getMarketingOverviewUrl, getSettingsUrl } from '~/utils/urls';
import OnboardingModal from '~/components/onboarding-modal';
import HelpIconButton from '~/components/help-icon-button';
import { STEP_NAME_KEY_MAP } from './constants';

/**
 * The onboarding modal with the Reddit setup steps in its sidebar.
 *
 * @param {Object} props React props.
 * @param {string} props.currentStep Key of the current step, from `STEP_NAME_KEY_MAP`.
 * @param {Function} [props.onStepClick] Called with the key of a previous step when it's clicked. Without it, the steps aren't clickable.
 * @param {JSX.Element} props.children The current step, rendered in `OnboardingModal.Content` and `OnboardingModal.Footer`.
 */
const SetupModal = ( { currentStep, onStepClick, children } ) => {
	const adminUrl = useAdminUrl();

	// Continuing from the accounts step completes the setup, so from the campaign
	// step closing goes to Settings, where Marketing > Reddit now leads. Before that
	// there is nothing to show for Reddit yet, so it goes to Marketing > Overview.
	const handleRequestClose = () => {
		window.location.href =
			adminUrl +
			( currentStep === STEP_NAME_KEY_MAP.paid_ads
				? getSettingsUrl()
				: getMarketingOverviewUrl() );
	};

	const steps = [
		{
			key: STEP_NAME_KEY_MAP.accounts,
			label: __( 'Set up your accounts', 'reddit-for-woocommerce' ),
		},
		{
			key: STEP_NAME_KEY_MAP.paid_ads,
			label: __( 'Create your campaign', 'reddit-for-woocommerce' ),
		},
	].map( ( step ) => {
		const isPrevious = Number( step.key ) < Number( currentStep );

		return {
			...step,
			isCompleted: isPrevious,
			onClick: isPrevious ? onStepClick : undefined,
		};
	} );

	return (
		<OnboardingModal
			title={ __( 'Set up Reddit', 'reddit-for-woocommerce' ) }
			steps={ steps }
			currentStep={ currentStep }
			onRequestClose={ handleRequestClose }
			headerActions={ <HelpIconButton eventContext="setup-reddit" /> }
		>
			{ children }
		</OnboardingModal>
	);
};

export default SetupModal;
