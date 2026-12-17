<?php
/**
 * REST controller for managing Jetpack connection state.
 *
 * This controller allows connecting, disconnecting, and verifying
 * Jetpack (WordPress.com) connection status. It supports routing merchants
 * to appropriate authorization URLs and stores consent state in WordPress options.
 *
 * @package RedditForWooCommerce\API\Site\Controllers
 */

namespace RedditForWooCommerce\API\Site\Controllers;

use RedditForWooCommerce\Config;
use Automattic\Jetpack\Connection\Manager;
use RedditForWooCommerce\Connection\WcsClient;
use RedditForWooCommerce\Utils\Storage\Options;
use RedditForWooCommerce\Utils\Storage\OptionDefaults;
use WP_REST_Request as Request;
use WP_REST_Response;

/**
 * Controller for the Jetpack connection REST endpoints.
 *
 * @since 0.1.0
 */
class JetpackAccountController extends RESTBaseController {

	/**
	 * WCS proxy request client.
	 *
	 * @var WcsClient
	 */
	protected WcsClient $wcs;

	/**
	 * Jetpack connection manager.
	 *
	 * @var Manager
	 */
	protected $manager;

	/**
	 * Cached connection state.
	 *
	 * @var bool|\WP_Error|null
	 */
	private $jetpack_connected_state;

	/**
	 * Mapping of logical page names to redirect paths.
	 *
	 * @var string[]
	 */
	private const NEXT_PATH_MAPPING = array(
		'setup-reddit' => '/reddit/setup',
		'reconnect'    => '/reddit/settings&subpath=/reconnect-wpcom-account',
	);

	/**
	 * Constructor.
	 *
	 * @param WcsClient $wcs    WCS proxy request client.
	 * @param Manager   $manager Jetpack connection manager.
	 */
	public function __construct( WcsClient $wcs, Manager $manager ) {
		$this->wcs     = $wcs;
		$this->manager = $manager;
	}

	/**
	 * Registers REST API routes.
	 */
	public function register_routes(): void {
		register_rest_route(
			Config::REST_NAMESPACE . '/jetpack',
			'/connect',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => $this->get_connect_callback(),
					'permission_callback' => array( $this, 'permissions_check' ),
					'args'                => $this->get_connect_params(),
				),
				array(
					'methods'             => 'DELETE',
					'callback'            => $this->get_disconnect_callback(),
					'permission_callback' => array( $this, 'permissions_check' ),
				),
				'schema' => array( $this, 'connect_callback_schema' ),
			)
		);

		register_rest_route(
			Config::REST_NAMESPACE . '/jetpack',
			'/connected',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => $this->get_connected_callback(),
					'permission_callback' => array( $this, 'permissions_check' ),
				),
			)
		);
	}

	/**
	 * Returns callback to initiate Jetpack connection.
	 *
	 * @return callable
	 */
	protected function get_connect_callback(): callable {
		return function ( Request $request ) {
			if ( ! $this->manager->is_connected() ) {
				$result = $this->manager->register();
			} else {
				// Reconnecting clears the site's shared credentials before registration can succeed.
				$result = $this->check_blog_token();
				if ( is_wp_error( $result ) ) {
					return new WP_REST_Response(
						array(
							'status'  => 'error',
							'message' => __( 'Unable to verify the WordPress.com connection. Please try again later.', 'reddit-for-woocommerce' ),
						),
						503
					);
				}

				if ( false === $result ) {
					$result = $this->manager->reconnect();
				}
			}

			if ( is_wp_error( $result ) ) {
				return new WP_REST_Response(
					array(
						'status'  => 'error',
						'message' => $result->get_error_message(),
					),
					400
				);
			}

			$next     = $request->get_param( 'next_page_name' );
			$path     = self::NEXT_PATH_MAPPING[ $next ];
			$redirect = admin_url( "admin.php?page=wc-admin&path={$path}" );
			$auth_url = $this->manager->get_authorization_url( null, $redirect );

			$auth_url = esc_url(
				add_query_arg(
					array( 'from' => 'reddit-for-woocommerce' ),
					$auth_url
				),
				null,
				'db'
			);

			return rest_ensure_response( array( 'url' => $auth_url ) );
		};
	}

	/**
	 * Returns schema for the connect endpoint.
	 *
	 * @return array
	 */
	public function connect_callback_schema(): array {
		return array(
			'title'      => 'jetpack_account',
			'type'       => 'object',
			'properties' => array(
				'url' => array(
					'type'        => 'string',
					'description' => __( 'The URL for making a connection to Jetpack (WordPress.com).', 'reddit-for-woocommerce' ),
					'context'     => array( 'view' ),
					'readonly'    => true,
				),
			),
		);
	}

	/**
	 * Returns allowed query parameters for the connect request.
	 *
	 * @return array
	 */
	protected function get_connect_params(): array {
		return array(
			'context'        => $this->get_context_param( array( 'default' => 'view' ) ),
			'next_page_name' => array(
				'description'       => __( 'Indicates the next page name mapped to the redirect URL when back from Jetpack authorization.', 'reddit-for-woocommerce' ),
				'type'              => 'string',
				'default'           => array_key_first( self::NEXT_PATH_MAPPING ),
				'enum'              => array_keys( self::NEXT_PATH_MAPPING ),
				'validate_callback' => 'rest_validate_request_arg',
			),
		);
	}

	/**
	 * Returns callback to disconnect from Jetpack.
	 *
	 * @return callable
	 */
	protected function get_disconnect_callback(): callable {
		return function () {
			$this->manager->remove_connection();
			Options::delete( OptionDefaults::IS_JETPACK_CONNECTED );

			return rest_ensure_response(
				array(
					'status'  => 'success',
					'message' => __( 'Successfully disconnected.', 'reddit-for-woocommerce' ),
				)
			);
		};
	}

	/**
	 * Returns callback to check Jetpack connection status.
	 *
	 * @return callable
	 */
	protected function get_connected_callback(): callable {
		return function () {
			$connected = $this->is_jetpack_connected();

			// A temporary failure must not block subsequent Reddit connection checks.
			if ( ! is_wp_error( $this->jetpack_connected_state ) ) {
				Options::set( OptionDefaults::IS_JETPACK_CONNECTED, $connected ? 'yes' : 'no' );
			}

			$user_data = $this->get_jetpack_user_data();

			return rest_ensure_response(
				array(
					'active'      => $this->display_boolean( $connected ),
					'owner'       => $this->display_boolean( $this->is_jetpack_connection_owner() ),
					'displayName' => $user_data['display_name'] ?? '',
					'email'       => $user_data['email'] ?? '',
				)
			);
		};
	}

	/**
	 * Determines if Jetpack is connected and token is valid.
	 *
	 * @return bool
	 */
	protected function is_jetpack_connected(): bool {
		if ( null === $this->jetpack_connected_state ) {
			$this->jetpack_connected_state = $this->manager->has_connected_owner() && $this->manager->is_connected()
				? $this->check_blog_token()
				: false;
		}

		return true === $this->jetpack_connected_state;
	}

	/**
	 * Check the site token independently of the current user's authorization.
	 *
	 * @since x.x.x
	 *
	 * @return bool|\WP_Error Token health, or an error if the check was inconclusive.
	 */
	private function check_blog_token() {
		$result = $this->manager->get_tokens()->validate_blog_token();

		// Jetpack groups rejected tokens with other non-200 responses under blog_token_check_failed.
		// Preserve transport errors such as http_request_failed so callers can retry safely.
		if ( is_wp_error( $result ) && in_array( $result->get_error_code(), array( 'blog_token_check_failed', 'malformed_token' ), true ) ) {
			return false;
		}

		return $result;
	}

	/**
	 * Determines if the current user is the Jetpack connection owner.
	 *
	 * @return bool
	 */
	protected function is_jetpack_connection_owner(): bool {
		return $this->manager->is_connection_owner();
	}

	/**
	 * Converts boolean to a string.
	 *
	 * @param bool $value Boolean value.
	 * @return string 'yes' or 'no'
	 */
	protected function display_boolean( bool $value ): string {
		return $value ? 'yes' : 'no';
	}

	/**
	 * Returns Jetpack user data for the connected account.
	 *
	 * @return array
	 */
	protected function get_jetpack_user_data(): array {
		$user_data = $this->manager->get_connected_user_data();
		return is_array( $user_data ) ? $user_data : array();
	}

	/**
	 * Sends a request to WCS to log TOS acceptance.
	 *
	 * @param string $email Email address.
	 * @return mixed
	 */
	public function mark_tos_accepted( string $email ) {
		return $this->wcs->proxy_post(
			'tos',
			array(
				'body' => wp_json_encode(
					array( 'email' => $email )
				),
			)
		);
	}
}
