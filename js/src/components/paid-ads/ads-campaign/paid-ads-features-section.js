/**
 * External dependencies
 */
import { __ } from '@wordpress/i18n';
import { megaphone, tag, Icon } from '@wordpress/icons';
import { Stack } from '@wordpress/ui';

/**
 * Internal dependencies
 */
import TitledCard from '~/components/titled-card';
import FreeAdCredit from '~/components/free-ad-credit';
import mobileViewUrl from '~/images/logo/mobile-view.svg';
import './paid-ads-features-section.scss';

function FeatureList() {
	const options = [
		{
			icon: tag,
			title: __( 'Feed', 'reddit-for-woocommerce' ),
			description: __(
				"Appear directly in Reddit's home and community feeds, blending with user-generated content.",
				'reddit-for-woocommerce'
			),
		},
		{
			icon: megaphone,
			title: __( 'Conversation threads', 'reddit-for-woocommerce' ),
			description: __(
				'Show ads within relevant discussions where people are actively engaging with topics related to your products.',
				'reddit-for-woocommerce'
			),
		},
		{
			icon: tag,
			title: __( 'Explore tab', 'reddit-for-woocommerce' ),
			description: __(
				'Reach users browsing trending posts and communities.',
				'reddit-for-woocommerce'
			),
		},
	];

	return (
		<div className="rfw-paid-ads-features-section__feature-info">
			<Stack
				className="rfw-paid-ads-feature-list"
				direction="column"
				gap="lg"
				render={ <ul /> }
			>
				{ options.map( ( option ) => (
					<Stack
						key={ option.title }
						className="rfw-paid-ads-feature-list-item"
						align="flex-start"
						gap="md"
						render={ <li /> }
					>
						<Icon
							className="rfw-paid-ads-feature-list-icon"
							icon={ option.icon }
							size={ 24 }
						/>
						<div>
							<TitledCard.RowTitle>
								{ option.title }
							</TitledCard.RowTitle>
							<TitledCard.Description>
								{ option.description }
							</TitledCard.Description>
						</div>
					</Stack>
				) ) }
			</Stack>
			<img
				className="rfw-paid-ads-feature-mobile-view-image"
				src={ mobileViewUrl }
				alt={ __(
					'Reddit site mobile view',
					'reddit-for-woocommerce'
				) }
			/>
		</div>
	);
}

/**
 * Renders a card that elaborates on the features of paid ads.
 */
export default function PaidAdsFeaturesSection() {
	return (
		<TitledCard
			className="rfw-paid-ads-features-section"
			title={ __( 'Ad campaign', 'reddit-for-woocommerce' ) }
		>
			<TitledCard.Description>
				{ __(
					"You're ready to launch a Reddit Ads campaign to reach your target audience across Reddit communities. Once your product catalog is synced and approved, ads will be generated and shown to relevant Reddit users.",
					'reddit-for-woocommerce'
				) }
			</TitledCard.Description>

			<Stack direction="column" gap="xs">
				<TitledCard.RowTitle>
					{ __(
						'Use Dynamic Ads to promote products',
						'reddit-for-woocommerce'
					) }
				</TitledCard.RowTitle>
				<TitledCard.Description>
					{ __(
						'Reddit Dynamic Ads automatically turn your product catalog into creative, delivering relevant, personalized ads across Reddit, including:',
						'reddit-for-woocommerce'
					) }
				</TitledCard.Description>
			</Stack>

			<FeatureList />
			<FreeAdCredit />
		</TitledCard>
	);
}
