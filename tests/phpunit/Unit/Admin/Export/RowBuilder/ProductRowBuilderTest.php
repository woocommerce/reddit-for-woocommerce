<?php
/**
 * Unit tests for the ProductRowBuilder class.
 */

namespace RedditForWooCommerce\Tests\Unit\Admin\Export\RowBuilder;

use WC_Product_Simple;
use WP_UnitTestCase;
use RedditForWooCommerce\Admin\Export\RowBuilder\ProductRowBuilder;

/**
 * @covers \RedditForWooCommerce\Admin\Export\RowBuilder\ProductRowBuilder
 */
class ProductRowBuilderTest extends WP_UnitTestCase {

	/**
	 * Instance under test.
	 *
	 * @var ProductRowBuilder
	 */
	private $row_builder;

	/**
	 * Set up test environment.
	 */
	public function set_up(): void {
		parent::set_up();
		$this->row_builder = new ProductRowBuilder();
	}

	/**
	 * Pins the catalog column mapping: `gtin` comes from the core
	 * GTIN/UPC/EAN/ISBN field (never from another identifier such as MPN),
	 * prices carry the store currency, and the description is plain text.
	 */
	public function test_build_row_maps_product_fields_to_catalog_columns() {
		$product = new WC_Product_Simple();
		$product->set_name( 'Test Product' );
		$product->set_description( '<p>Test Description</p>' );
		$product->set_regular_price( '199.99' );
		$product->set_sale_price( '149.99' );
		$product->set_global_unique_id( '9780306406157' );
		$product->save();

		$row = $this->row_builder->build_row( $product );

		$this->assertSame(
			array(
				'id'           => (string) $product->get_id(),
				'title'        => 'Test Product',
				'description'  => 'Test Description',
				'image_link'   => '',
				'price'        => '199.99 USD',
				'sale_price'   => '149.99 USD',
				'gtin'         => '9780306406157',
				'availability' => 'in_stock',
			),
			array_diff_key( $row, array( 'link' => '' ) )
		);
	}
}
