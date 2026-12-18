/**
 * External dependencies
 */
import { __ } from '@wordpress/i18n';
import { createInterpolateElement } from '@wordpress/element';
import { Notice } from '@wordpress/ui';

/**
 * Internal dependencies
 */
import AppNotice from '~/components/app-notice';
import { REDDIT_BUSINESS_REGISTRATION_URL } from '~/constants';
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
			actions={
				<Notice.ActionButtonLink
					variant="solid"
					href={ REDDIT_BUSINESS_REGISTRATION_URL }
					openInNewTab
					rel="noopener noreferrer"
				>
					{ __(
						'Create Business Account',
						'reddit-for-woocommerce'
					) }
				</Notice.ActionButtonLink>
			}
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
