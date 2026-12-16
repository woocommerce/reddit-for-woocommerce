/**
 * External dependencies
 */
import { __ } from '@wordpress/i18n';
import { createInterpolateElement } from '@wordpress/element';

/**
 * Internal dependencies
 */
import AppNotice from '~/components/app-notice';
import CreateBusinessAccountButton from '~/components/create-business-account-button';
import useExistingBusinessAccounts from '~/hooks/useExistingBusinessAccounts';

/**
 * React component that displays a warning notice and a button to create a Reddit Business Account
 * if no existing business accounts are found for the user.
 *
 * @return {JSX.Element|null} A warning notice with a button to create a business account, or null if accounts exist or resolution is not finished.
 */
const CreateBusinessAccountNotice = () => {
	const { existingAccounts, hasFinishedResolution } =
		useExistingBusinessAccounts();

	if ( ! hasFinishedResolution || existingAccounts?.length > 0 ) {
		return null;
	}

	return (
		<AppNotice
			intent="warning"
			className="rfw-reddit-create-business-account-notice"
			actions={ <CreateBusinessAccountButton variant="primary" /> }
		>
			{ createInterpolateElement(
				__(
					"We couldn't find a Reddit Business Account. Create one, then come back and click <strong>Connect to a different Reddit account</strong> to link it.",
					'reddit-for-woocommerce'
				),
				{
					strong: <strong />,
				}
			) }
		</AppNotice>
	);
};

export default CreateBusinessAccountNotice;
