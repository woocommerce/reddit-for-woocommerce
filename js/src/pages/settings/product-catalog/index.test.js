/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

/**
 * Internal dependencies
 */
import { rfwData } from '~/constants';
import useSettings from '~/hooks/useSettings';
import ProductCatalog from '.';
import useExportPoller from './useExportPoller';
import useProductCatalogExport from './useProductCatalogExport';

jest.mock( '~/constants', () => ( { rfwData: {} } ) );
jest.mock( '~/hooks/useSettings', () => jest.fn() );
jest.mock( '~/utils/tracks', () => ( { recordRfwEvent: jest.fn() } ) );
jest.mock( './catalog-role-notice', () => () => null );
jest.mock( './useExportPoller', () => jest.fn() );
jest.mock( './useProductCatalogExport', () => jest.fn() );

const lastExportTime = 'December 18, 2026 at 12:00 pm';
const csvUrl = 'https://example.com/catalog.csv';
const missingFileMessage = /The CSV file may have been deleted/;
const progressMessage = /We’re generating your CSV file/;
const generateCsv = jest.fn();

function renderCatalog( {
	lastExport = '',
	fileUrl = '',
	exportInProgress = false,
	shouldTriggerExport = false,
} = {} ) {
	Object.assign( rfwData, {
		isExportInProgress: exportInProgress ? '1' : '',
		lastTimestamp: lastExport,
		exportFileUrl: fileUrl,
	} );
	useSettings.mockReturnValue( {
		lastExportTimeStamp: lastExport,
		exportFileUrl: fileUrl,
		shouldTriggerExport,
		hasFinishedResolution: true,
	} );
	return within( render( <ProductCatalog /> ).container );
}

describe( 'ProductCatalog', () => {
	beforeEach( () => {
		jest.clearAllMocks();
		useProductCatalogExport.mockReturnValue( { generateCsv } );
	} );

	it( 'offers to regenerate an available CSV', () => {
		const catalog = renderCatalog( {
			lastExport: lastExportTime,
			fileUrl: csvUrl,
		} );

		expect( screen.getByText( /Last exported on/ ) ).toBeInTheDocument();
		expect(
			screen.getByRole( 'button', { name: 'Regenerate CSV' } )
		).toBeEnabled();
		expect(
			catalog.queryByText( missingFileMessage )
		).not.toBeInTheDocument();
	} );

	it( 'shows a non-dismissible error notice when a previously exported CSV is missing', () => {
		const catalog = renderCatalog( { lastExport: lastExportTime } );

		const notice = catalog
			.getByText( missingFileMessage )
			.closest( '.rfw-app-notice' );
		expect( notice ).toHaveClass(
			'rfw-product-catalog__missing-file-notice'
		);
		expect( notice ).toHaveAttribute(
			'data-wp-ui-notice-politeness',
			'polite'
		);
		expect(
			within( notice ).queryByRole( 'button' )
		).not.toBeInTheDocument();
		expect(
			screen.getByRole( 'button', { name: 'Generate CSV' } )
		).toBeEnabled();
	} );

	it( 'offers to generate the first CSV without a missing-file notice', () => {
		const catalog = renderCatalog();

		expect(
			screen.getByText( /not synced to Reddit yet/ )
		).toBeInTheDocument();
		expect(
			screen.getByRole( 'button', { name: 'Generate CSV' } )
		).toBeEnabled();
		expect(
			catalog.queryByText( missingFileMessage )
		).not.toBeInTheDocument();
	} );

	it( 'hides the notice while generating a replacement CSV and after it completes', async () => {
		useProductCatalogExport.mockImplementation( ( onSuccess ) => ( {
			generateCsv: onSuccess,
		} ) );
		const catalog = renderCatalog( { lastExport: lastExportTime } );

		const button = screen.getByRole( 'button', { name: 'Generate CSV' } );
		await userEvent.click( button );

		expect( button ).toHaveAccessibleName( 'Generate CSV' );
		expect( button ).toHaveClass( 'is-busy' );
		expect( button ).toBeDisabled();
		expect( screen.getByText( progressMessage ) ).toBeInTheDocument();
		expect(
			catalog.queryByText( missingFileMessage )
		).not.toBeInTheDocument();

		const [ , onTick ] = useExportPoller.mock.lastCall;
		act( () => {
			onTick( {
				status: 'completed',
				fileUrl: csvUrl,
				lastExport: lastExportTime,
			} );
		} );

		expect(
			screen.getByRole( 'button', { name: 'Regenerate CSV' } )
		).toBeEnabled();
		expect(
			catalog.queryByText( missingFileMessage )
		).not.toBeInTheDocument();
	} );

	it( 'shows progress without a missing-file notice when loaded during a re-export', () => {
		const catalog = renderCatalog( {
			lastExport: lastExportTime,
			exportInProgress: true,
		} );

		expect( screen.getByText( progressMessage ) ).toBeInTheDocument();
		expect(
			screen.getByRole( 'button', { name: 'Generate CSV' } )
		).toBeDisabled();
		expect(
			catalog.queryByText( missingFileMessage )
		).not.toBeInTheDocument();
	} );

	it( 'starts an automatic export without showing a missing-file notice', () => {
		const catalog = renderCatalog( {
			lastExport: lastExportTime,
			shouldTriggerExport: true,
		} );

		expect( generateCsv ).toHaveBeenCalledTimes( 1 );
		expect(
			catalog.queryByText( missingFileMessage )
		).not.toBeInTheDocument();
	} );
} );
