/**
 * Internal dependencies
 */
import useMenuLinkUpdate from '~/hooks/useMenuLinkUpdate';
import SetupStepper from './setup-stepper';

/**
 * The entry page component of the Onboarding flow. The flow renders in a full-screen
 * modal over the WordPress admin.
 */
const Onboarding = () => {
	useMenuLinkUpdate();

	return <SetupStepper />;
};

export default Onboarding;
