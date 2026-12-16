/**
 * External dependencies
 */
import classnames from 'classnames';
import { speak } from '@wordpress/a11y';
import { useEffect, useRef } from '@wordpress/element';
import { Notice } from '@wordpress/ui';

/**
 * Renders a notice that announces its message to screen readers.
 *
 * `Notice.List` from `@wordpress/ui` only announces notices added after the list
 * itself is on the page. Ours often appear together with the content around them,
 * so this announces the message when the notice appears and whenever it changes.
 *
 * ## Usage
 *
 * ```jsx
 * <AppNotice
 * 	intent="warning"
 * 	actions={ <Notice.ActionButton>Try again</Notice.ActionButton> }
 * >
 * 	My message
 * </AppNotice>
 * ```
 *
 * @param {Object} props React props.
 * @param {'neutral'|'info'|'warning'|'success'|'error'} [props.intent] Intent of the notice.
 * @param {string} [props.className] Additional CSS class name to be appended.
 * @param {JSX.Element} [props.actions] Buttons or links shown below the message.
 * @param {JSX.Element} props.children The message.
 */
const AppNotice = ( { intent, className, actions, children } ) => {
	const messageRef = useRef( null );
	const announcedRef = useRef( '' );

	useEffect( () => {
		const message = messageRef.current.textContent;

		if ( message !== announcedRef.current ) {
			announcedRef.current = message;
			speak( message, 'polite' );
		}
	} );

	return (
		<Notice.Root
			intent={ intent }
			className={ classnames( 'rfw-app-notice', className ) }
		>
			<Notice.Description ref={ messageRef } render={ <div /> }>
				{ children }
			</Notice.Description>
			{ actions && <Notice.Actions>{ actions }</Notice.Actions> }
		</Notice.Root>
	);
};

export default AppNotice;
