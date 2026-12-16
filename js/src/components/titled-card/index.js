/**
 * External dependencies
 */
import classnames from 'classnames';
import { Card, Stack, Text } from '@wordpress/ui';

/**
 * Internal dependencies
 */
import './index.scss';

/**
 * A card with its title inside the card, in the card header.
 *
 * @param {Object} props React props.
 * @param {string} props.title Card title, rendered as a level 2 heading.
 * @param {JSX.Element} [props.actions] Card-level actions, such as a button, shown at the end of the header.
 * @param {string} [props.className] Additional CSS class name to be appended.
 * @param {JSX.Element} [props.children] Card content.
 */
const TitledCard = ( { title, actions, className, children } ) => {
	return (
		<Card.Root className={ classnames( 'rfw-titled-card', className ) }>
			<Card.Header
				className="rfw-titled-card__header"
				render={
					<Stack
						direction="row"
						align="center"
						justify="space-between"
						gap="md"
						wrap="wrap"
					/>
				}
			>
				<Card.Title render={ <h2 /> }>{ title }</Card.Title>
				{ actions }
			</Card.Header>
			<Card.Content
				className="rfw-titled-card__content"
				render={ <Stack direction="column" gap="lg" /> }
			>
				{ children }
			</Card.Content>
		</Card.Root>
	);
};

/**
 * Secondary text in a titled card, such as a description or status line.
 *
 * @param {Object} props React props.
 * @param {JSX.Element} props.children Text content.
 * @param {string} [props.className] Additional CSS class name to be appended.
 */
const Description = ( { children, className } ) => (
	<Text
		render={ <p /> }
		className={ classnames( 'rfw-titled-card__description', className ) }
	>
		{ children }
	</Text>
);

/**
 * Bold line of text in a titled card, such as the label above a description.
 *
 * @param {Object} props React props.
 * @param {JSX.Element} props.children Text content.
 */
const RowTitle = ( { children } ) => (
	<Text variant="heading-md" render={ <p /> }>
		{ children }
	</Text>
);

/**
 * A row with text on the left and an action, such as a button, on the right.
 * The action moves below the text on narrow screens.
 *
 * @param {Object} props React props.
 * @param {string} [props.title] Bold line above the description.
 * @param {JSX.Element} [props.description] Secondary text.
 * @param {JSX.Element} [props.action] Content on the right side.
 */
const Row = ( { title, description, action } ) => (
	<Stack align="center" gap="lg" wrap="wrap">
		<Stack
			className="rfw-titled-card__row-text"
			direction="column"
			gap="xs"
		>
			{ title && <RowTitle>{ title }</RowTitle> }
			{ description && <Description>{ description }</Description> }
		</Stack>
		{ action && (
			<Stack gap="sm" wrap="wrap">
				{ action }
			</Stack>
		) }
	</Stack>
);

TitledCard.Description = Description;
TitledCard.Row = Row;
TitledCard.RowTitle = RowTitle;

export default TitledCard;
