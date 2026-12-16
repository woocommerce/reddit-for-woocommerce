/**
 * External dependencies
 */
import { __ } from '@wordpress/i18n';
import { Card, Collapsible, CollapsibleCard, Text } from '@wordpress/ui';
import { chevronDown, Icon } from '@wordpress/icons';

/**
 * Internal dependencies
 */
import { faqItems } from '~/components/paid-ads/ads-campaign/faqs';
import { recordRfwEvent } from '~/utils/tracks';

/**
 * Clicking on faq items to collapse or expand it on the Settings page.
 *
 * @event rfw_setup_ads_faq
 * @property {string} id FAQ identifier
 * @property {string} action (`expand`|`collapse`)
 * @property {string} context Indicates which page / module the FAQ is in
 */

/**
 * Settings card with the Reddit Ads FAQs, collapsed by default.
 *
 * Uses the onboarding FAQs' event name and context, so FAQ clicks from both places
 * report together.
 *
 * @fires rfw_setup_ads_faq When the user expands or collapses an FAQ item.
 */
const Faqs = () => {
	return (
		<CollapsibleCard.Root className="rfw-settings-card rfw-settings-faqs">
			<CollapsibleCard.Header render={ <h2 /> }>
				<Card.Title>
					{ __(
						'Frequently asked questions',
						'reddit-for-woocommerce'
					) }
				</Card.Title>
			</CollapsibleCard.Header>
			<CollapsibleCard.Content>
				<div className="rfw-settings-faqs__items">
					{ faqItems.map( ( { trackId, question, answer } ) => (
						<Collapsible.Root
							key={ trackId }
							className="rfw-settings-faqs__item"
							onOpenChange={ ( isOpen ) => {
								recordRfwEvent( 'rfw_setup_ads_faq', {
									id: trackId,
									action: isOpen ? 'expand' : 'collapse',
									context: 'setup-ads',
								} );
							} }
						>
							<Text variant="heading-md" render={ <h3 /> }>
								<Collapsible.Trigger className="rfw-settings-faqs__question">
									<span>{ question }</span>
									<Icon icon={ chevronDown } size={ 24 } />
								</Collapsible.Trigger>
							</Text>
							<Collapsible.Panel className="rfw-settings-faqs__answer">
								{ answer }
							</Collapsible.Panel>
						</Collapsible.Root>
					) ) }
				</div>
			</CollapsibleCard.Content>
		</CollapsibleCard.Root>
	);
};

export default Faqs;
