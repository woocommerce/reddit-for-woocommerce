/**
 * External dependencies
 */
import { __ } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import { CheckboxControl, Stack, Text } from '@wordpress/ui';

/**
 * Internal dependencies
 */
import AppModal from '~/components/app-modal';
import AppButton from '~/components/app-button';
import { useAppDispatch } from '~/data';

/**
 * Confirm the action to disconnect the Reddit account.
 *
 * @event rfw_disconnect_reddit_account_confirm_modal_button_click
 */

/**
 * Renders a modal to confirm the action to disconnect the Reddit account.
 *
 * @fires rfw_disconnect_reddit_account_confirm_modal_button_click When the user confirms the action to disconnect the Reddit account.
 *
 * @param {Object} props React props
 * @param {Function} props.onRequestClose Callback to close the modal.
 * @param {Function} props.onDisconnected Callback to be called when the disconnected action is completed.
 * @param {Function} props.disconnectAction Callback for disconnecting the account.
 */
export default function ConfirmModal( {
	onRequestClose,
	onDisconnected,
	disconnectAction,
} ) {
	const [ isAgreed, setAgreed ] = useState( false );
	const [ isDisconnecting, setDisconnecting ] = useState( false );
	const dispatcher = useAppDispatch();

	const handleRequestClose = () => {
		if ( isDisconnecting ) {
			return;
		}
		onRequestClose();
	};

	const handleConfirmClick = () => {
		const disconnect =
			disconnectAction || dispatcher.disconnectRedditAccount;

		setDisconnecting( true );
		disconnect()
			.then( () => {
				onDisconnected();
				onRequestClose();
			} )
			.catch( () => {
				setDisconnecting( false );
			} );
	};

	return (
		<AppModal
			className="rfw-disconnect-accounts-modal"
			title={ __(
				'Disconnect Reddit account?',
				'reddit-for-woocommerce'
			) }
			isDismissible={ ! isDisconnecting }
			buttons={ [
				<AppButton
					key="1"
					__next40pxDefaultSize
					isSecondary
					disabled={ isDisconnecting }
					onClick={ handleRequestClose }
				>
					{ __( 'Cancel', 'reddit-for-woocommerce' ) }
				</AppButton>,
				<AppButton
					key="2"
					__next40pxDefaultSize
					isPrimary
					isDestructive
					loading={ isDisconnecting }
					disabled={ ! isAgreed }
					onClick={ handleConfirmClick }
					eventName="rfw_disconnect_reddit_account_confirm_modal_button_click"
				>
					{ __(
						'Disconnect Reddit account',
						'reddit-for-woocommerce'
					) }
				</AppButton>,
			] }
			onRequestClose={ handleRequestClose }
		>
			<Stack direction="column" gap="xl">
				<Text render={ <p /> }>
					{ __(
						"Your product catalog will be deleted from Reddit, and campaigns created from WooCommerce will be archived. Your store stops sending conversion data to Reddit. This can't be undone.",
						'reddit-for-woocommerce'
					) }
				</Text>
				<CheckboxControl
					label={ __(
						"I understand this can't be undone.",
						'reddit-for-woocommerce'
					) }
					checked={ isAgreed }
					disabled={ isDisconnecting }
					onCheckedChange={ setAgreed }
				/>
			</Stack>
		</AppModal>
	);
}
