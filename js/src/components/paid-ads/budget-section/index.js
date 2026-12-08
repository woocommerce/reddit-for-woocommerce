/**
 * External dependencies
 */
import { __ } from '@wordpress/i18n';
import { Notice } from '@wordpress/ui';

/**
 * Internal dependencies
 */
import TitledCard from '~/components/titled-card';
import BudgetSetup from '../budget-setup';
import './index.scss';

/**
 * Renders a card for setting up the campaign budget.
 */
const BudgetSection = () => {
	return (
		<TitledCard
			className="rfw-budget-section"
			title={ __( 'Set your budget', 'reddit-for-woocommerce' ) }
		>
			<div className="rfw-budget-section__intro">
				<TitledCard.RowTitle>
					{ __( 'Average daily budget', 'reddit-for-woocommerce' ) }
				</TitledCard.RowTitle>
				<TitledCard.Description>
					{ __(
						'These values are based on your settings and the budgets of similar advertisers.',
						'reddit-for-woocommerce'
					) }
				</TitledCard.Description>
			</div>

			<BudgetSetup />

			<Notice.Root intent="info">
				<Notice.Description>
					{ __(
						'We recommend running campaigns at least 1 month so it can learn to optimize for your business. To run ads on Reddit, you need to have billing information set up in your Reddit Ads account.',
						'reddit-for-woocommerce'
					) }
				</Notice.Description>
				<Notice.Actions>
					<Notice.ActionLink
						href="https://ads.reddit.com/billing"
						openInNewTab
					>
						{ __( 'Set up billing', 'reddit-for-woocommerce' ) }
					</Notice.ActionLink>
				</Notice.Actions>
			</Notice.Root>
		</TitledCard>
	);
};

export default BudgetSection;
