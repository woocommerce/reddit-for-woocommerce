/**
 * External dependencies
 */
import { Spinner, Stack } from '@wordpress/ui';

/**
 * Internal dependencies
 */
import './index.scss';

/**
 * Renders a text with a leading <Spinner>.
 *
 * @param {Object} props React props.
 * @param {string} props.text Loading text.
 */
export default function LoadingLabel( { text } ) {
	return (
		<Stack className="rfw-loading-label" align="center" gap="sm">
			<Spinner color="currentColor" />
			{ text }
		</Stack>
	);
}
