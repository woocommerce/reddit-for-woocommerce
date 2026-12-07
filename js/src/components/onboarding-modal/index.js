/**
 * External dependencies
 */
import { __ } from '@wordpress/i18n';
import classnames from 'classnames';
import { Button, Modal } from '@wordpress/components';
import { useInstanceId } from '@wordpress/compose';
import { check, close, Icon } from '@wordpress/icons';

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

	const content = (
		<>
			<span className="rfw-onboarding-modal__step-icon" aria-hidden>
				{ isCompleted && <Icon icon={ check } size={ 16 } /> }
			</span>
			<span className="rfw-onboarding-modal__step-label">{ label }</span>
			{ isCompleted && (
				<span className="screen-reader-text">
					{ __( '(completed)', 'reddit-for-woocommerce' ) }
				</span>
			) }
		</>
	);

	return (
		<li aria-current={ isCurrent ? 'step' : undefined }>
			{ onClick ? (
				<button
					type="button"
					className={ className }
					onClick={ () => onClick( key ) }
				>
					{ content }
				</button>
			) : (
				<div className={ className }>{ content }</div>
			) }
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
 * The current step renders its body in `OnboardingModal.Content` and its buttons in
 * `OnboardingModal.Footer`, so each step owns the actions that depend on its state.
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
				<nav
					className="rfw-onboarding-modal__sidebar"
					aria-labelledby={ titleId }
				>
					<h1
						id={ titleId }
						className="rfw-onboarding-modal__sidebar-title"
					>
						{ title }
					</h1>
					<ol className="rfw-onboarding-modal__steps">
						{ steps.map( ( step ) => (
							<SidebarStep
								key={ step.key }
								step={ step }
								isCurrent={ step.key === currentStep }
							/>
						) ) }
					</ol>
				</nav>

				<div className="rfw-onboarding-modal__main">
					<header className="rfw-onboarding-modal__header">
						<img
							className="rfw-onboarding-modal__logo"
							src={ redditLogoURL }
							alt={ __( 'Reddit', 'reddit-for-woocommerce' ) }
							height="24"
						/>
						<div className="rfw-onboarding-modal__header-actions">
							{ headerActions }
							<Button
								icon={ close }
								label={ __(
									'Close',
									'reddit-for-woocommerce'
								) }
								onClick={ onRequestClose }
							/>
						</div>
					</header>
					{ children }
				</div>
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
		<div className="rfw-onboarding-modal__content-inner">{ children }</div>
	</div>
);

/**
 * Footer with the buttons of the current step, aligned to the end.
 *
 * @param {Object} props React props.
 * @param {JSX.Element} props.children Buttons.
 */
const Footer = ( { children } ) => (
	<footer className="rfw-onboarding-modal__footer">{ children }</footer>
);

OnboardingModal.Content = Content;
OnboardingModal.Footer = Footer;

export default OnboardingModal;
