/**
 * External dependencies
 */
import { __ } from '@wordpress/i18n';
import { Card, Collapsible, CollapsibleCard, Text } from '@wordpress/ui';
import { chevronDown, Icon } from '@wordpress/icons';

/**
 * Internal dependencies
 */
import { faqItems } from './faq-items';
import { recordRfwEvent } from '~/utils/tracks';
import './index.scss';

/**
 * Clicking on faq items to collapse or expand it in the onboarding flow or on the Settings page.
 *
 * @event rfw_setup_ads_faq
 * @property {string} id FAQ identifier
 * @property {string} action (`expand`|`collapse`)
 * @property {string} context Indicates which page / module the FAQ is in
 */

/**
 * Card with the Reddit Ads FAQs, collapsed by default.
 *
 * Onboarding and Settings both render it with the same `context`, so FAQ clicks from
 * both places report together.
 *
 * @fires rfw_setup_ads_faq When the user expands or collapses an FAQ item.
 */
const FaqsCard = () => {
	return (
		<CollapsibleCard.Root className="rfw-titled-card rfw-faqs-card">
			<CollapsibleCard.Header render={ <h2 /> }>
				<Card.Title>
					{ __(
						'Frequently asked questions',
						'reddit-for-woocommerce'
					) }
				</Card.Title>
			</CollapsibleCard.Header>
			<CollapsibleCard.Content>
				<div className="rfw-faqs-card__items">
					{ faqItems.map( ( { trackId, question, answer } ) => (
						<Collapsible.Root
							key={ trackId }
							className="rfw-faqs-card__item"
							onOpenChange={ ( isOpen ) => {
								recordRfwEvent( 'rfw_setup_ads_faq', {
									id: trackId,
									action: isOpen ? 'expand' : 'collapse',
									context: 'setup-ads',
								} );
							} }
						>
							<Text variant="heading-md" render={ <h3 /> }>
								<Collapsible.Trigger className="rfw-faqs-card__question">
									<span>{ question }</span>
									<Icon icon={ chevronDown } size={ 24 } />
								</Collapsible.Trigger>
							</Text>
							<Collapsible.Panel className="rfw-faqs-card__answer">
								{ answer }
							</Collapsible.Panel>
						</Collapsible.Root>
					) ) }
				</div>
			</CollapsibleCard.Content>
		</CollapsibleCard.Root>
	);
};

export default FaqsCard;
