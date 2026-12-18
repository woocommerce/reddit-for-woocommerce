/**
 * External dependencies
 */
import { __ } from '@wordpress/i18n';
import classnames from 'classnames';
import { Button, Modal } from '@wordpress/components';
import { useInstanceId } from '@wordpress/compose';
import { check, close, Icon } from '@wordpress/icons';
import { Stack, Text, VisuallyHidden } from '@wordpress/ui';

/**
 * Internal dependencies
 */
import redditLogoURL from '~/images/logo/reddit-wide.svg';
import './index.scss';

/**
 * @typedef {Object} OnboardingModalStep
 * @property {string} key Unique key of the step.
 * @property {string} label Step label shown in the sidebar.
 * @property {boolean} [isCompleted] Whether the step is completed.
 * @property {Function} [onClick] Called with the step key when the step is clicked. Steps without it are not clickable.
 */

// The dashed circle that WooCommerce's payments onboarding shows next to the steps
// that aren't completed, so both flows mark their steps the same way.
const pendingStepIcon = (
	<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
		<path d="M5 17.7C5.4 18.2 5.8 18.6 6.2 18.9L7.3 17.5C6.9 17.2 6.6 16.9 6.3 16.5L5 17.7ZM5 6.3L6.4 7.4C6.7 7 7 6.7 7.4 6.4L6.3 5C5.8 5.4 5.4 5.8 5 6.3ZM5.1 14.1L3.4 14.6C3.6 15.2 3.8 15.7 4.1 16.2L5.6 15.4C5.4 15 5.2 14.6 5.1 14.1ZM4.8 12V11.3L3 11.1V12.9L4.7 12.7C4.8 12.5 4.8 12.2 4.8 12ZM7.8 19.9C8.3 20.2 8.9 20.4 9.4 20.6L9.9 18.9C9.4 18.8 9 18.6 8.6 18.4L7.8 19.9ZM19 6.3C18.6 5.8 18.2 5.4 17.8 5.1L16.7 6.5C17.1 6.8 17.4 7.1 17.7 7.5L19 6.3ZM18.9 9.9L20.6 9.4C20.4 8.8 20.2 8.3 19.9 7.8L18.4 8.6C18.6 9 18.8 9.4 18.9 9.9ZM5.6 8.6L4.1 7.8C3.8 8.3 3.6 8.8 3.4 9.4L5.1 9.9C5.2 9.4 5.4 9 5.6 8.6ZM7.8 4.1L8.6 5.6C9 5.4 9.4 5.2 9.9 5.1L9.4 3.4C8.8 3.6 8.3 3.8 7.8 4.1ZM16.6 17.6L17.7 19C18.2 18.6 18.6 18.2 18.9 17.8L17.5 16.7C17.3 17 17 17.3 16.6 17.6ZM18.4 15.4L19.9 16.2C20.2 15.7 20.4 15.1 20.6 14.6L18.9 14.1C18.8 14.6 18.6 15 18.4 15.4ZM21 11.1L19.3 11.3V12.7L21 12.9V12V11.1ZM11.1 3L11.3 4.7H12.7L12.9 3H11.1ZM14.1 5.1C14.6 5.2 15 5.4 15.4 5.6L16.2 4.1C15.7 3.8 15.1 3.6 14.6 3.4L14.1 5.1ZM12 19.2H11.3L11.1 21H12.9L12.7 19.3C12.5 19.2 12.2 19.2 12 19.2ZM14.1 18.9L14.6 20.6C15.2 20.4 15.7 20.2 16.2 19.9L15.4 18.4C15 18.6 14.6 18.8 14.1 18.9Z" />
	</svg>
);

/**
 * A step in the sidebar. Steps with an `onClick` handler render as buttons.
 *
 * @param {Object} props React props.
 * @param {OnboardingModalStep} props.step The step.
 * @param {boolean} props.isCurrent Whether this is the current step.
 */
const SidebarStep = ( { step, isCurrent } ) => {
	const { key, label, isCompleted = false, onClick } = step;
	const className = classnames( 'rfw-onboarding-modal__step', {
		'is-current': isCurrent,
		'is-completed': isCompleted,
	} );

	return (
		<li aria-current={ isCurrent ? 'step' : undefined }>
			<Stack
				className={ className }
				align="center"
				gap="sm"
				render={
					onClick ? (
						<button
							type="button"
							onClick={ () => onClick( key ) }
						/>
					) : undefined
				}
			>
				<span className="rfw-onboarding-modal__step-icon" aria-hidden>
					{ isCompleted ? (
						<Icon icon={ check } size={ 16 } />
					) : (
						<Icon icon={ pendingStepIcon } size={ 24 } />
					) }
				</span>
				<span className="rfw-onboarding-modal__step-label">
					{ label }
				</span>
				{ isCompleted && (
					<VisuallyHidden render={ <span /> }>
						{ __( '(completed)', 'reddit-for-woocommerce' ) }
					</VisuallyHidden>
				) }
			</Stack>
		</li>
	);
};

/**
 * Full-screen modal for the onboarding flow, with the steps in a sidebar and the
 * current step on the right.
 *
 * It's built on the `@wordpress/components` `Modal` rather than the `@wordpress/ui`
 * `Dialog`, because the steps open `@wordpress/components` modals of their own (for
 * example the skip-ads confirmation). `@wordpress/ui` overlays stack above those, so
 * a nested modal would open behind this one.
 *
 * The current step renders its body in `OnboardingModal.Content`, opened by an
 * `OnboardingModal.Intro`, and its buttons in `OnboardingModal.Footer`, so each step
 * owns the actions that depend on its state.
 *
 * @param {Object} props React props.
 * @param {string} props.title Title above the steps, which also labels the modal.
 * @param {Array<OnboardingModalStep>} props.steps Steps shown in the sidebar.
 * @param {string} props.currentStep Key of the current step.
 * @param {Function} props.onRequestClose Called when the modal is closed with the close button or the Escape key.
 * @param {JSX.Element} [props.headerActions] Extra content shown before the close button in the header.
 * @param {JSX.Element} props.children The current step.
 */
const OnboardingModal = ( {
	title,
	steps,
	currentStep,
	onRequestClose,
	headerActions,
	children,
} ) => {
	const titleId = `rfw-onboarding-modal-title-${ useInstanceId(
		OnboardingModal
	) }`;

	return (
		<Modal
			// rfw-admin-page scopes the plugin's shared styles, since the modal renders
			// in a portal outside the admin page.
			className="rfw-admin-page rfw-onboarding-modal"
			overlayClassName="rfw-onboarding-modal__overlay"
			isFullScreen
			__experimentalHideHeader
			shouldCloseOnClickOutside={ false }
			onRequestClose={ onRequestClose }
			aria={ { labelledby: titleId } }
		>
			<div className="rfw-onboarding-modal__layout">
				<Stack
					className="rfw-onboarding-modal__sidebar"
					direction="column"
					gap="lg"
					render={ <nav /> }
					aria-labelledby={ titleId }
				>
					<Text
						id={ titleId }
						className="rfw-onboarding-modal__sidebar-title"
						variant="heading-md"
						render={ <h1 /> }
					>
						{ title }
					</Text>
					<ol className="rfw-onboarding-modal__steps">
						{ steps.map( ( step ) => (
							<SidebarStep
								key={ step.key }
								step={ step }
								isCurrent={ step.key === currentStep }
							/>
						) ) }
					</ol>
				</Stack>

				<Stack
					className="rfw-onboarding-modal__main"
					direction="column"
				>
					<Stack
						className="rfw-onboarding-modal__header"
						align="center"
						justify="space-between"
						gap="lg"
						render={ <header /> }
					>
						<img
							className="rfw-onboarding-modal__logo"
							src={ redditLogoURL }
							alt={ __( 'Reddit', 'reddit-for-woocommerce' ) }
							height="24"
						/>
						<Stack align="center" gap="sm">
							{ headerActions }
							<Button
								icon={ close }
								label={ __(
									'Close',
									'reddit-for-woocommerce'
								) }
								onClick={ onRequestClose }
							/>
						</Stack>
					</Stack>
					{ children }
				</Stack>
			</div>
		</Modal>
	);
};

/**
 * Scrollable body of the current step.
 *
 * @param {Object} props React props.
 * @param {JSX.Element} props.children Step content, usually a stack of cards.
 */
const Content = ( { children } ) => (
	<div className="rfw-onboarding-modal__content">
		<Stack
			className="rfw-onboarding-modal__content-inner"
			direction="column"
			gap="2xl"
		>
			{ children }
		</Stack>
	</div>
);

/**
 * Centered heading and description that open a step, above its cards.
 *
 * @param {Object} props React props.
 * @param {string} props.title Step heading, rendered as a level 2 heading.
 * @param {string} [props.description] Text below the heading.
 */
const Intro = ( { title, description } ) => (
	<Stack className="rfw-onboarding-modal__intro" direction="column" gap="md">
		<Text variant="heading-xl" render={ <h2 /> }>
			{ title }
		</Text>
		{ description && (
			<Text
				className="rfw-onboarding-modal__intro-description"
				render={ <p /> }
			>
				{ description }
			</Text>
		) }
	</Stack>
);

/**
 * Footer with the buttons of the current step, aligned to the end.
 *
 * @param {Object} props React props.
 * @param {JSX.Element} props.children Buttons.
 */
const Footer = ( { children } ) => (
	<Stack
		className="rfw-onboarding-modal__footer"
		align="center"
		justify="flex-end"
		gap="sm"
		wrap="wrap"
		render={ <footer /> }
	>
		{ children }
	</Stack>
);

OnboardingModal.Content = Content;
OnboardingModal.Intro = Intro;
OnboardingModal.Footer = Footer;

export default OnboardingModal;
