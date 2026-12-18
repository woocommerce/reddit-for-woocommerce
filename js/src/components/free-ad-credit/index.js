/**
 * External dependencies
 */
import { __ } from '@wordpress/i18n';
import { Notice } from '@wordpress/ui';

/**
 * Renders a notice about the ad credits new Reddit Ads advertisers might get.
 */
const FreeAdCredit = () => {
	return (
		<Notice.Root intent="success">
			<Notice.Description>
				{ __(
					'New to Reddit Ads? You might be eligible for ad credits when you spend a certain amount in your first 60 days.',
					'reddit-for-woocommerce'
				) }
			</Notice.Description>
		</Notice.Root>
	);
};

export default FreeAdCredit;
