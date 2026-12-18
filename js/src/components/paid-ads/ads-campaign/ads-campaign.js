/**
 * External dependencies
 */
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { useAdaptiveFormContext } from '~/components/adaptive-form';
import OnboardingModal from '~/components/onboarding-modal';
import FaqsCard from '~/components/faqs-card';
import BudgetSection from '../budget-section';
import PaidAdsFeaturesSection from './paid-ads-features-section';
import CatalogRoleNotice from '~/pages/settings/product-catalog/catalog-role-notice';
import useRedditAccountConfig from '~/hooks/useRedditAccountConfig';

/**
 * @typedef {import('~/components/adaptive-form/adaptive-form-context').AdaptiveFormContext} AdaptiveFormContext
 */

/**
 * Renders the campaign step of the onboarding modal: the step's intro, the ad campaign
 * and budget cards, the FAQs, and the step's buttons in the modal footer.
 *
 * Please note that this component relies on a CampaignAssetsForm's context and custom adapter,
 * so it expects a `CampaignAssetsForm` to exist in its parents.
 *
 * @param {Object} props React props.
 * @param {(formContext: AdaptiveFormContext) => JSX.Element | JSX.Element} [props.skipButton] A React element or function to render the "Skip" button. If a function is passed, it receives the form context and returns the button element.
 * @param {(formContext: AdaptiveFormContext) => JSX.Element | JSX.Element} [props.continueButton] A React element or function to render the "Continue" button. If a function is passed, it receives the form context and returns the button element.
 */
export default function AdsCampaign( { skipButton, continueButton } ) {
	const formContext = useAdaptiveFormContext();
	const { catalog_id: catalogId, hasFinishedResolution } =
		useRedditAccountConfig();

	return (
		<>
			<OnboardingModal.Content>
				<OnboardingModal.Intro
					title={ __(
						'Create a campaign to advertise your products',
						'reddit-for-woocommerce'
					) }
					description={ __(
						"You're ready to launch a Reddit Ads campaign to reach your target audience across Reddit communities. Once your product catalog is synced and approved, ads will be generated and shown to relevant Reddit users.",
						'reddit-for-woocommerce'
					) }
				/>
				<PaidAdsFeaturesSection />
				<BudgetSection />
				{ hasFinishedResolution && ! catalogId && (
					<CatalogRoleNotice />
				) }
				<FaqsCard />
			</OnboardingModal.Content>

			<OnboardingModal.Footer>
				{ typeof skipButton === 'function'
					? skipButton( formContext )
					: skipButton }

				{ typeof continueButton === 'function'
					? continueButton( formContext )
					: continueButton }
			</OnboardingModal.Footer>
		</>
	);
}
