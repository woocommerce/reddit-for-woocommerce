/**
 * External dependencies
 */
import { Button } from '@wordpress/components';
import { Spinner } from '@wordpress/ui';
import classnames from 'classnames';

/**
 * Internal dependencies
 */
import { recordRfwEvent } from '~/utils/tracks';
import './index.scss';

/**
 * Renders a Button component with extra props.
 *
 * Set `loading` to `true` and it will render a disabled Button that shows only a loading spinner in place of its content.
 *
 * Set `eventName` and upon `onClick` it will call `recordRfwEvent` with provided `eventName` and `eventProps`.
 *
 * ## Usage
 *
 * ```jsx
 * <AppButton loading>
 * 		Click Me
 * </AppButton>
 * ```
 *
 * @param {*} props Props to be forwarded to {@link Button}.
 * @param {boolean} [props.loading] If true, the button will be disabled and its content replaced by a loading spinner, keeping the button's size.
 */
const AppButton = ( props ) => {
	const {
		className,
		disabled,
		loading,
		eventName,
		eventProps,
		text: passedInText,
		children,
		onClick = () => {},
		...rest
	} = props;

	const handleClick = ( ...args ) => {
		if ( eventName ) {
			recordRfwEvent( eventName, eventProps );
		}

		onClick( ...args );
	};

	const disabledButton = disabled || loading;
	const classes = [
		'rfw-app-button',
		className,
		loading && 'rfw-app-button--loading',
	];

	if ( passedInText ) {
		if ( rest.icon ) {
			classes.push( 'rfw-app-button--icon-with-text' );
		}
		if ( rest.iconPosition === 'right' ) {
			classes.push( 'rfw-app-button--icon-position-right' );
		}
	}

	return (
		<Button
			className={ classnames( ...classes ) }
			disabled={ disabledButton }
			aria-disabled={ disabledButton }
			text={ passedInText }
			onClick={ handleClick }
			{ ...rest }
		>
			{ loading ? (
				<>
					{ children }
					<Spinner className="rfw-app-button__spinner" />
				</>
			) : (
				children
			) }
		</Button>
	);
};

export default AppButton;
