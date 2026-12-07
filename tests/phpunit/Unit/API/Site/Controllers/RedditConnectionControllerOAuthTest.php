<?php
/**
 * Unit tests for RedditConnectionController::initiate_oauth().
 *
 * @package RedditForWooCommerce\Tests\Unit\API\Site\Controllers
 */

namespace RedditForWooCommerce\Tests\Unit\API\Site\Controllers;

use WP_UnitTestCase;
use WP_REST_Response;
use WP_Error;
use WC_Logger_Interface;
use RedditForWooCommerce\API\Site\Controllers\RedditConnectionController;
use RedditForWooCommerce\API\AdPartner\AdPartnerApi;
use RedditForWooCommerce\Connection\WcsClient;

/**
 * @covers \RedditForWooCommerce\API\Site\Controllers\RedditConnectionController::initiate_oauth
 */
class RedditConnectionControllerOAuthTest extends WP_UnitTestCase {

	/**
	 * The shape of the authorization URL WordPress.com builds for the connect flow.
	 */
	private const CANONICAL_OAUTH_URL = 'https://www.reddit.com/api/v1/authorize?client_id=abc123&redirect_uri=https%253A%252F%252Fpublic-api.wordpress.com%252Fwpcom%252Fv2%252Fwc%252Freddit%252Fauthorize&response_type=code&scope=adsread,history,read,adsedit,adsconversions&state=eyJzaXRlX2lkIjoxfQ&duration=permanent';

	/**
	 * Register page prefix the controller wraps the OAuth URL in.
	 */
	private const REGISTER_PREFIX = 'https://ads.reddit.com/register/?utm_source=partnership&utm_name=woo_commerce&utm_term=woo_commerce&dest-ext=';

	/**
	 * @var WcsClient
	 */
	private $wcs_mock;

	/**
	 * @var RedditConnectionController
	 */
	private $controller;

	/**
	 * Logger returned by `wc_get_logger()` while a test replaces it.
	 *
	 * @var WC_Logger_Interface|null
	 */
	private $logger;

	public function set_up(): void {
		parent::set_up();

		$this->wcs_mock   = $this->createMock( WcsClient::class );
		$this->controller = new RedditConnectionController(
			$this->wcs_mock,
			$this->createMock( AdPartnerApi::class )
		);
	}

	public function tear_down(): void {
		remove_all_filters( 'woocommerce_logging_class' );
		$this->logger = null;

		parent::tear_down();
	}

	/**
	 * Makes WCS return the given `connection/connect` payload.
	 *
	 * @param array $data Response data.
	 */
	private function mock_connect_response( array $data ): void {
		$this->wcs_mock->method( 'proxy_get' )
			->with( 'connection/connect', $this->anything() )
			->willReturn( new WP_REST_Response( $data, 200 ) );
	}

	/**
	 * Replaces the WooCommerce logger with a mock and returns it.
	 *
	 * @return WC_Logger_Interface&\PHPUnit\Framework\MockObject\MockObject
	 */
	private function replace_logger() {
		$this->logger = $this->createMock( WC_Logger_Interface::class );
		add_filter(
			'woocommerce_logging_class',
			function () {
				return $this->logger;
			}
		);

		return $this->logger;
	}

	public function test_canonical_oauth_url_is_wrapped_in_register_link() {
		$this->mock_connect_response( array( 'oauth_url' => self::CANONICAL_OAUTH_URL ) );

		$data = $this->controller->initiate_oauth()->get_data();

		$this->assertSame(
			array( 'url' => self::REGISTER_PREFIX . rawurlencode( self::CANONICAL_OAUTH_URL ) ),
			$data
		);
	}

	public function test_scheme_and_host_are_compared_case_insensitively() {
		$oauth_url = 'HTTPS://WWW.REDDIT.COM/api/v1/authorize?client_id=abc123&state=xyz';
		$this->mock_connect_response( array( 'oauth_url' => $oauth_url ) );

		$data = $this->controller->initiate_oauth()->get_data();

		$this->assertSame( self::REGISTER_PREFIX . rawurlencode( $oauth_url ), $data['url'] ?? null );
	}

	public function test_canonical_oauth_url_is_not_logged() {
		$this->replace_logger()->expects( $this->never() )->method( 'alert' );
		$this->mock_connect_response( array( 'oauth_url' => self::CANONICAL_OAUTH_URL ) );

		$this->controller->initiate_oauth();
	}

	public function test_missing_oauth_url_returns_existing_error() {
		$this->mock_connect_response( array() );

		$data = $this->controller->initiate_oauth()->get_data();

		$this->assertSame(
			array(
				'status'  => 'error',
				'message' => 'Invalid response from WCS. OAuth URL missing.',
			),
			$data
		);
	}

	public function test_wcs_error_returns_500() {
		$this->wcs_mock->method( 'proxy_get' )
			->willReturn( new WP_Error( 'wcs_error', 'WCS is down' ) );

		$response = $this->controller->initiate_oauth();

		$this->assertSame( 500, $response->get_status() );
		$this->assertSame(
			array(
				'status'  => 'error',
				'message' => 'WCS is down',
			),
			$response->get_data()
		);
	}

	/**
	 * Values WordPress.com never returns for the connect flow.
	 *
	 * @return array
	 */
	public function rejected_oauth_url_provider(): array {
		return array(
			'plain http'             => array( 'http://www.reddit.com/api/v1/authorize?client_id=abc' ),
			'javascript scheme'      => array( 'javascript:alert(1)' ),
			'userinfo'               => array( 'https://user:pass@www.reddit.com/api/v1/authorize?client_id=abc' ),
			'username only'          => array( 'https://user@www.reddit.com/api/v1/authorize?client_id=abc' ),
			'explicit default port'  => array( 'https://www.reddit.com:443/api/v1/authorize?client_id=abc' ),
			'non-default port'       => array( 'https://www.reddit.com:8443/api/v1/authorize?client_id=abc' ),
			'other host'             => array( 'https://evil.example/api/v1/authorize?client_id=abc' ),
			'bare reddit.com'        => array( 'https://reddit.com/api/v1/authorize?client_id=abc' ),
			'look-alike host'        => array( 'https://www.reddit.com.evil.example/api/v1/authorize?client_id=abc' ),
			'backslash host trick'   => array( 'https://www.reddit.com\\@evil.example/api/v1/authorize?client_id=abc' ),
			'other path'             => array( 'https://www.reddit.com/login?dest=https://evil.example' ),
			'longer path'            => array( 'https://www.reddit.com/api/v1/authorize/extra?client_id=abc' ),
			'path prefix only'       => array( 'https://www.reddit.com/api/v1/authorize.compact?client_id=abc' ),
			'fragment'               => array( 'https://www.reddit.com/api/v1/authorize?client_id=abc#frag' ),
			'empty fragment'         => array( 'https://www.reddit.com/api/v1/authorize?client_id=abc#' ),
			'protocol relative'      => array( '//www.reddit.com/api/v1/authorize?client_id=abc' ),
			'not a url'              => array( 'not a url' ),
			'array value'            => array( array( 'https://www.reddit.com/api/v1/authorize' ) ),
			'integer value'          => array( 42 ),
			'leading whitespace'     => array( ' https://www.reddit.com/api/v1/authorize?client_id=abc' ),
		);
	}

	/**
	 * @dataProvider rejected_oauth_url_provider
	 *
	 * @param mixed $oauth_url Upstream value.
	 */
	public function test_unexpected_oauth_url_is_rejected( $oauth_url ) {
		$this->replace_logger()->expects( $this->once() )->method( 'alert' );
		$this->mock_connect_response( array( 'oauth_url' => $oauth_url ) );

		$response = $this->controller->initiate_oauth();
		$data     = $response->get_data();

		$this->assertSame( 200, $response->get_status() );
		$this->assertSame( 'error', $data['status'] ?? null );
		$this->assertSame( 'Invalid response from WCS. OAuth URL is not a Reddit authorization URL.', $data['message'] ?? null );
		$this->assertArrayNotHasKey( 'url', $data );
	}

	public function test_rejected_oauth_url_is_logged_without_query_string() {
		$logged = array();
		$this->replace_logger()
			->expects( $this->once() )
			->method( 'alert' )
			->willReturnCallback(
				function ( $message, $context = array() ) use ( &$logged ) {
					$logged[] = $message . ' ' . wp_json_encode( $context );
				}
			);
		$this->mock_connect_response( array( 'oauth_url' => 'https://evil.example/api/v1/authorize?state=secret#frag' ) );

		$this->controller->initiate_oauth();

		$this->assertCount( 1, $logged );
		$this->assertStringContainsString( 'evil.example', $logged[0] );
		$this->assertStringContainsString( '/api/v1/authorize', $logged[0] );
		$this->assertStringNotContainsString( 'secret', $logged[0] );
		$this->assertStringNotContainsString( 'frag', $logged[0] );
	}
}
