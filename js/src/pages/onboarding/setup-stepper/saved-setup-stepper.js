/**
 * External dependencies
 */
import { useState } from '@wordpress/element';

/**
 * Internal dependencies
 */
import { STEP_NAME_KEY_MAP } from './constants';
import { recordStepperChangeEvent } from '~/utils/tracks';
import SetupModal from './setup-modal';
import SetupAccounts from './setup-accounts';
import SetupPaidAds from './setup-paid-ads';

/**
 * @param {Object} props React props
 * @param {string} [props.savedStep] A saved step overriding the current step
 */
const SavedSetupStepper = ( { savedStep } ) => {
	const [ step, setStep ] = useState(
		savedStep ?? STEP_NAME_KEY_MAP.accounts
	);

	const handleSetupAccountsContinue = () => {
		setStep( STEP_NAME_KEY_MAP.paid_ads );
	};

	// `SetupModal` only makes the previous steps clickable, so this only goes back.
	const handleStepClick = ( stepKey ) => {
		recordStepperChangeEvent( 'rfw_setup_mc', stepKey );
		setStep( stepKey );
	};

	return (
		<SetupModal currentStep={ step } onStepClick={ handleStepClick }>
			{ step === STEP_NAME_KEY_MAP.accounts && (
				<SetupAccounts onContinue={ handleSetupAccountsContinue } />
			) }
			{ step === STEP_NAME_KEY_MAP.paid_ads && <SetupPaidAds /> }
		</SetupModal>
	);
};

export default SavedSetupStepper;
