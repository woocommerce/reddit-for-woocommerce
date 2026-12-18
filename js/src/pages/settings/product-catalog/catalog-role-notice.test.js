/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

/**
 * Internal dependencies
 */
import CatalogRoleNotice from './catalog-role-notice';
import useRedditAccountConfig from '~/hooks/useRedditAccountConfig';
import useCreateCatalog from '~/hooks/useCreateCatalog';
import { rfwData } from '~/constants';

jest.mock( '~/hooks/useRedditAccountConfig', () => jest.fn() );
jest.mock( '~/hooks/useCreateCatalog', () => jest.fn() );
jest.mock( '~/constants', () => ( {
	rfwData: { isCurrencySupported: true, supportedCurrencies: [ 'USD' ] },
} ) );
const baseAccountConfig = {
	catalog_id: '',
	business_id: 'biz_123',
	pixel_id: 'pix_456',
	hasFinishedResolution: true,
};

const baseCreateCatalog = {
	createCatalog: jest.fn(),
	loading: false,
	createdCatalogId: '',
	errorCode: 0,
};

describe( 'CatalogRoleNotice', () => {
	beforeEach( () => {
		useCreateCatalog.mockReturnValue( baseCreateCatalog );
		rfwData.isCurrencySupported = true;
	} );

	it( 'renders the unsupported currency message distinctly from the generic error notice', () => {
		rfwData.isCurrencySupported = false;
		useRedditAccountConfig.mockReturnValue( {
			...baseAccountConfig,
			catalog_error: 'UNSUPPORTED_CURRENCY',
		} );

		const { container } = render( <CatalogRoleNotice /> );

		expect(
			within( container ).getByText( /Store currency is not supported/i )
		).toBeInTheDocument();
		expect(
			within( container ).queryByText( /check the/i )
		).not.toBeInTheDocument();
	} );

	it( 'renders the generic error notice for an unrecognised error code', () => {
		useRedditAccountConfig.mockReturnValue( {
			...baseAccountConfig,
			catalog_error: 'SOMETHING_ELSE',
		} );

		const { container } = render( <CatalogRoleNotice /> );

		expect(
			within( container ).getByText( /some error creating the Catalog/i )
		).toBeInTheDocument();
		expect(
			within( container ).queryByText(
				/Store currency is not supported/i
			)
		).not.toBeInTheDocument();
	} );

	it( 'links to the Reddit members page when the account lacks the catalog role', () => {
		useRedditAccountConfig.mockReturnValue( {
			...baseAccountConfig,
			catalog_error: 'PERMISSION_ERROR',
		} );

		render( <CatalogRoleNotice /> );

		expect( screen.getByRole( 'link', { name: /here/ } ) ).toHaveAttribute(
			'href',
			'https://ads.reddit.com/business/biz_123/members'
		);
	} );

	it( 'warns that replacing the existing catalog can not be undone', () => {
		useRedditAccountConfig.mockReturnValue( {
			...baseAccountConfig,
			catalog_error: 'CATALOG_ALREADY_EXISTS',
		} );

		const { container } = render( <CatalogRoleNotice /> );

		expect(
			within( container ).getByText( /this can not be undone/i )
		).toBeInTheDocument();
	} );

	it.each( [
		[ 'the currency is unsupported', false, false ],
		[ 'the catalog is being created', true, true ],
	] )(
		'ignores clicks on the create catalog button when %s',
		async ( _, isCurrencySupported, loading ) => {
			const createCatalog = jest.fn();
			rfwData.isCurrencySupported = isCurrencySupported;
			useCreateCatalog.mockReturnValue( {
				...baseCreateCatalog,
				createCatalog,
				loading,
			} );
			useRedditAccountConfig.mockReturnValue( baseAccountConfig );

			render( <CatalogRoleNotice /> );

			const button = screen.getByRole( 'button', {
				name: 'Create Catalog',
			} );
			expect( button ).toHaveAttribute( 'aria-disabled', 'true' );

			await userEvent.click( button );
			expect( createCatalog ).not.toHaveBeenCalled();
		}
	);

	it.each( [
		[ 'Create Catalog', 'SOMETHING_ELSE', false ],
		[ 'Replace Catalog', 'CATALOG_ALREADY_EXISTS', true ],
	] )(
		'starts the catalog creation from the "%s" button',
		async ( name, catalogError, shouldReplace ) => {
			const createCatalog = jest.fn();
			useCreateCatalog.mockReturnValue( {
				...baseCreateCatalog,
				createCatalog,
			} );
			useRedditAccountConfig.mockReturnValue( {
				...baseAccountConfig,
				catalog_error: catalogError,
			} );

			render( <CatalogRoleNotice /> );

			await userEvent.click( screen.getByRole( 'button', { name } ) );
			expect( createCatalog ).toHaveBeenCalledWith( shouldReplace );
		}
	);

	it( 'enables the create catalog button and hides the currency message once the currency is supported', () => {
		useRedditAccountConfig.mockReturnValue( {
			...baseAccountConfig,
			catalog_error: 'UNSUPPORTED_CURRENCY',
		} );

		const { container } = render( <CatalogRoleNotice /> );

		expect( within( container ).getByRole( 'button' ) ).toBeEnabled();
		expect(
			within( container ).queryByText(
				/Store currency is not supported/i
			)
		).not.toBeInTheDocument();
	} );
} );
