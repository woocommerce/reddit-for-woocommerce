/**
 * External dependencies
 */
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import useMenuLinkUpdate from '~/hooks/useMenuLinkUpdate';
import MainPageHeader from '~/components/main-page-header';
import SetupStepper from './setup-stepper';

/**
 * The entry page component of the Onboarding flow. The flow renders in a full-screen
 * modal over the WordPress admin, with the plugin's page header behind it.
 */
const Onboarding = () => {
	useMenuLinkUpdate();

	return (
		<>
			<MainPageHeader
				sectionTitle={ __( 'Set up Reddit', 'reddit-for-woocommerce' ) }
			/>
			<SetupStepper />
		</>
	);
};

export default Onboarding;
