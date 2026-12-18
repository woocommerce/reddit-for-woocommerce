/**
 * External dependencies
 */
import { __ } from '@wordpress/i18n';
import { createInterpolateElement } from '@wordpress/element';
import { Link, Notice, Stack, Text } from '@wordpress/ui';

/**
 * Internal dependencies
 */
import AppNotice from '~/components/app-notice';
import UnsupportedCurrencyMessage from '~/components/unsupported-currency-message';
import useCreateCatalog from '~/hooks/useCreateCatalog';
import useRedditAccountConfig from '~/hooks/useRedditAccountConfig';
import { rfwData } from '~/constants';

/**
 * React component that displays a warning notice with link to set the catalog role and create the catalog
 * if no catalog is created for the user.
 *
 * @return {JSX.Element|null} A warning notice with a link to set the catalog role and create the catalog, or null if resolution is not finished.
 */
const CatalogRoleNotice = () => {
	const {
		catalog_id: catalogId,
		catalog_error: catalogError,
		business_id: businessId,
		pixel_id: pixelId,
		hasFinishedResolution,
	} = useRedditAccountConfig();

	const { createCatalog, loading, createdCatalogId, errorCode } =
		useCreateCatalog();
	const catalogCreationError = errorCode || catalogError;

	if (
		! hasFinishedResolution ||
		catalogId ||
		createdCatalogId ||
		! businessId ||
		! pixelId
	) {
		return null;
	}

	const rolesLink = `https://ads.reddit.com/business/${ businessId }/members`;

	const permissionsErrorNotice = (
		<Text render={ <p /> }>
			{ createInterpolateElement(
				__(
					"Your account doesn't have the Catalog Manager role, which is required for catalog creation. Please assign it by going to <strong>Your Account › Edit › Member Details & Business Role</strong> › Advanced Role <link>here</link>. Once the role is assigned, please click Create Catalog.",
					'reddit-for-woocommerce'
				),
				{
					strong: <strong />,
					link: (
						<Link href={ rolesLink } tone="neutral" openInNewTab />
					),
				}
			) }
		</Text>
	);

	const pixelAlreadyAttachedNotice = (
		<Text render={ <p /> }>
			{ createInterpolateElement(
				__(
					'Catalog creation failed because the pixel is already associated with an existing catalog. Please click <strong>Replace Catalog</strong> to delete the existing catalog and create a new one.',
					'reddit-for-woocommerce'
				),
				{
					strong: <strong />,
				}
			) }{ ' ' }
			<br />
			<strong>
				{ __(
					'Careful: this can not be undone.',
					'reddit-for-woocommerce'
				) }
			</strong>
		</Text>
	);

	const otherErrorNotice = (
		<Text render={ <p /> }>
			{ createInterpolateElement(
				__(
					'There was some error creating the Catalog. Please check the <link>logs</link> for more details.',
					'reddit-for-woocommerce'
				),
				{
					link: (
						<Link
							href="/wp-admin/admin.php?page=wc-status&tab=logs"
							tone="neutral"
							openInNewTab
						/>
					),
				}
			) }
		</Text>
	);

	const isPermissionError = catalogCreationError === 'PERMISSION_ERROR';
	const isCatalogAlreadyExists =
		catalogCreationError === 'CATALOG_ALREADY_EXISTS';
	// Use the live store currency rather than the stored error, so the notice clears
	// and the button re-enables as soon as the merchant switches to a supported currency.
	const isUnsupportedCurrency = rfwData?.isCurrencySupported === false;
	const isOtherError =
		! isPermissionError &&
		! isCatalogAlreadyExists &&
		! isUnsupportedCurrency;

	return (
		<AppNotice
			intent="warning"
			className="rfw-reddit-catalog-role-notice"
			actions={
				<Notice.ActionButton
					variant="outline"
					loading={ loading }
					disabled={ loading || isUnsupportedCurrency }
					onClick={ () => createCatalog( isCatalogAlreadyExists ) }
				>
					{ isCatalogAlreadyExists
						? __( 'Replace Catalog', 'reddit-for-woocommerce' )
						: __( 'Create Catalog', 'reddit-for-woocommerce' ) }
				</Notice.ActionButton>
			}
		>
			<Stack direction="column" gap="sm">
				{ isPermissionError && permissionsErrorNotice }
				{ isCatalogAlreadyExists && pixelAlreadyAttachedNotice }
				{ isUnsupportedCurrency && <UnsupportedCurrencyMessage /> }
				{ isOtherError && otherErrorNotice }
			</Stack>
		</AppNotice>
	);
};

export default CatalogRoleNotice;
