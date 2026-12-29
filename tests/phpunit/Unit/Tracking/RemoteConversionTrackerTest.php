<?php
/**
 * Tests for RemoteConversionTracker dispatch and logging behaviour.
 *
 * PageVisit and ViewContent are high-volume beacons and must be dispatched
 * fire-and-forget (non-blocking) so a visitor's page view is never held on the
 * WCS/Reddit round trip. Purchase and AddToCart continue to go through Action
 * Scheduler and are sent blocking from that background context.
 *
 * Failed blocking sends must be recorded even when debug logging is off, so
 * lost events are visible to support instead of being silently dropped.
 *
 * @package RedditForWooCommerce\Tests\Integration\Tracking
 */

namespace RedditForWooCommerce\Tests\Integration\Tracking;

use WP_UnitTestCase;
use WP_REST_Response;
use WC_Product_Simple;
use RedditForWooCommerce\Tracking\RemoteConversionTracker;
use RedditForWooCommerce\Tracking\ConversionEventLogger;
use RedditForWooCommerce\Connection\WcsClient;
use RedditForWooCommerce\Utils\Storage\Options;
use RedditForWooCommerce\Utils\Storage\OptionDefaults;

/**
 * @covers \RedditForWooCommerce\Tracking\RemoteConversionTracker
 */
class RemoteConversionTrackerTest extends WP_UnitTestCase {

	/**
	 * Copy of $_SERVER taken before each test, restored afterwards.
	 *
	 * @var array
	 */
	private array $server_backup = array();

	public function set_up(): void {
		parent::set_up();
		$this->server_backup = $_SERVER;
		Options::set( OptionDefaults::PIXEL_ID, 'pixel-123' );
	}

	public function tear_down(): void {
		$_SERVER = $this->server_backup;
		Options::delete( OptionDefaults::PIXEL_ID );
		Options::delete( OptionDefaults::DUMMY_PURCHASE_TRACKED );
		Options::delete( OptionDefaults::COLLECT_PII );
		parent::tear_down();
	}

	/**
	 * A non-2xx response is logged even without debug mode enabled.
	 */
	public function test_send_logs_failed_event_without_debug(): void {
		$this->assertFalse(
			defined( 'REDDIT_FOR_WOOCOMMERCE_DEBUG' ) && REDDIT_FOR_WOOCOMMERCE_DEBUG,
			'This test asserts default (non-debug) behaviour.'
		);

		$client = $this->createMock( WcsClient::class );
		$client->method( 'proxy_post' )->willReturn( new WP_REST_Response( array(), 400 ) );

		$logger = $this->createMock( ConversionEventLogger::class );
		$logger->expects( $this->once() )
			->method( 'log_event' )
			->with( 'PAGE_VISIT', 400, $this->anything() );

		( new RemoteConversionTracker( $client, $logger ) )
			->send( array( 'data' => array() ), array( 'event' => 'PAGE_VISIT' ) );
	}

	/**
	 * A successful (2xx) response is not logged when debug mode is off, to avoid
	 * flooding the logs on normal traffic.
	 */
	public function test_send_does_not_log_success_without_debug(): void {
		$client = $this->createMock( WcsClient::class );
		$client->method( 'proxy_post' )->willReturn( new WP_REST_Response( array(), 200 ) );

		$logger = $this->createMock( ConversionEventLogger::class );
		$logger->expects( $this->never() )->method( 'log_event' );

		( new RemoteConversionTracker( $client, $logger ) )
			->send( array( 'data' => array() ), array( 'event' => 'PAGE_VISIT' ) );
	}

	/**
	 * Builds a tracker whose WCS client asserts the `blocking` flag it receives.
	 *
	 * @param bool $expected_blocking Expected value of proxy_post()'s $blocking arg.
	 * @return RemoteConversionTracker
	 */
	private function tracker_expecting_blocking( bool $expected_blocking ): RemoteConversionTracker {
		$client = $this->createMock( WcsClient::class );
		$client->expects( $this->once() )
			->method( 'proxy_post' )
			->with(
				$this->anything(), // path
				$this->anything(), // payload
				false,             // requires_auth (unchanged existing behaviour)
				array(),           // headers
				$expected_blocking // blocking — the assertion under test
			)
			->willReturn( new WP_REST_Response( array(), 202 ) );

		return new RemoteConversionTracker( $client, $this->createMock( ConversionEventLogger::class ) );
	}

	/**
	 * PageVisit is dispatched non-blocking.
	 */
	public function test_page_view_dispatches_non_blocking(): void {
		$this->tracker_expecting_blocking( false )->track_page_view( 'evt-page' );
	}

	/**
	 * ViewContent is dispatched non-blocking.
	 */
	public function test_view_content_dispatches_non_blocking(): void {
		$this->tracker_expecting_blocking( false )->track_view_content( 0, 'evt-view' );
	}

	/**
	 * The Action Scheduler path (send() with defaults) stays blocking so its
	 * result can still be inspected/logged in the background context.
	 */
	public function test_send_defaults_to_blocking(): void {
		$this->tracker_expecting_blocking( true )->send(
			array( 'data' => array() ),
			array( 'event' => 'PURCHASE' )
		);
	}

	/**
	 * Captures the payloads track_dummy_purchase() dispatches, without sending them.
	 *
	 * @param array $payloads Receives each dispatched payload.
	 * @return RemoteConversionTracker Tracker whose dispatched payloads land in $payloads.
	 */
	private function dummy_purchase_tracker( array &$payloads ): RemoteConversionTracker {
		$hook = 'reddit_for_woocommerce_send_conversion_event';

		remove_all_actions( $hook );
		add_action(
			$hook,
			function ( $payload ) use ( &$payloads ) {
				$payloads[] = $payload;
			}
		);

		return new RemoteConversionTracker(
			$this->createMock( WcsClient::class ),
			$this->createMock( ConversionEventLogger::class )
		);
	}

	/**
	 * Paid order statuses a store may hold, plus a store with no orders.
	 *
	 * @return array<string,array{0:string|null}>
	 */
	public function store_order_states(): array {
		return array(
			'completed order'  => array( 'completed' ),
			'processing order' => array( 'processing' ),
			'on-hold order'    => array( 'on-hold' ),
			'no orders'        => array( null ),
		);
	}

	/**
	 * The onboarding purchase is synthetic, whatever orders the store has.
	 *
	 * @dataProvider store_order_states
	 *
	 * @param string|null $status Status of the store's only order, or null for no orders.
	 */
	public function test_dummy_purchase_sends_synthetic_data_only( ?string $status ): void {
		$order = null;

		if ( null !== $status ) {
			$product = new WC_Product_Simple();
			$product->set_name( 'Real Customer Product' );
			$product->set_regular_price( 49.99 );
			$product->save();

			$order = wc_create_order();
			$order->add_product( $product, 2 );
			$order->set_currency( 'EUR' );
			$order->calculate_totals();
			$order->set_status( $status );
			$order->save();
		}

		$payloads = array();
		$this->dummy_purchase_tracker( $payloads )->track_dummy_purchase();

		$this->assertCount( 1, $payloads );

		$event    = $payloads[0]['data']['events'][0];
		$metadata = $event['metadata'];

		$this->assertSame( 'PURCHASE', $event['type']['tracking_type'] );
		$this->assertSame( get_woocommerce_currency(), $metadata['currency'] );
		$this->assertSame( 0.0, $metadata['value'] );
		$this->assertSame( 0, $metadata['item_count'] );
		$this->assertSame( array(), $metadata['products'] );
		$this->assertTrue( wp_is_uuid( $metadata['conversion_id'], 4 ) );
		$this->assertSame( home_url( '/' ), $event['event_source_url'] );

		if ( $order ) {
			$encoded = wp_json_encode( $payloads[0] );

			$this->assertStringNotContainsString( $order->get_order_key(), $encoded );
			$this->assertStringNotContainsString( 'Real Customer Product', $encoded );
		}
	}

	/**
	 * Nothing is sent once the onboarding purchase has been tracked.
	 */
	public function test_dummy_purchase_is_skipped_when_already_tracked(): void {
		Options::set( OptionDefaults::DUMMY_PURCHASE_TRACKED, 'yes' );

		$payloads = array();
		$this->dummy_purchase_tracker( $payloads )->track_dummy_purchase();

		$this->assertSame( array(), $payloads );
	}

	/**
	 * Sending the onboarding purchase records it as tracked.
	 */
	public function test_dummy_purchase_marks_itself_tracked(): void {
		$payloads = array();
		$this->dummy_purchase_tracker( $payloads )->track_dummy_purchase();

		$this->assertSame( 'yes', Options::get( OptionDefaults::DUMMY_PURCHASE_TRACKED ) );
	}

	/**
	 * Each send gets its own conversion ID, so Reddit never sees a reused one.
	 */
	public function test_dummy_purchase_generates_a_new_conversion_id_per_send(): void {
		$payloads = array();
		$tracker  = $this->dummy_purchase_tracker( $payloads );

		$tracker->track_dummy_purchase();
		Options::delete( OptionDefaults::DUMMY_PURCHASE_TRACKED );
		$tracker->track_dummy_purchase();

		$this->assertCount( 2, $payloads );
		$this->assertNotSame(
			$payloads[0]['data']['events'][0]['metadata']['conversion_id'],
			$payloads[1]['data']['events'][0]['metadata']['conversion_id']
		);
	}

	/**
	 * Customer match keys stay off the onboarding purchase even with PII collection on.
	 */
	public function test_dummy_purchase_omits_match_keys_when_pii_collection_is_on(): void {
		Options::set( OptionDefaults::COLLECT_PII, 'yes' );

		$admin_id = self::factory()->user->create( array( 'role' => 'administrator' ) );
		update_user_meta( $admin_id, 'billing_email', 'admin@example.com' );
		update_user_meta( $admin_id, 'billing_phone', '+15555550100' );
		wp_set_current_user( $admin_id );

		// Request context so the event carries a `user` block for match keys to land in.
		$_SERVER['REMOTE_ADDR']     = '192.0.2.10';
		$_SERVER['HTTP_USER_AGENT'] = 'Mozilla/5.0 user-agent';

		$payloads = array();
		$this->dummy_purchase_tracker( $payloads )->track_dummy_purchase();

		$this->assertCount( 1, $payloads );

		$user = $payloads[0]['data']['events'][0]['user'];

		$this->assertArrayHasKey( 'user_agent', $user );
		$this->assertArrayNotHasKey( 'email', $user );
		$this->assertArrayNotHasKey( 'phone_number', $user );
		$this->assertArrayNotHasKey( 'external_id', $user );
	}

	/**
	 * An unpaid order queues nothing, and still queues its Purchase once it is paid.
	 *
	 * @dataProvider provide_unpaid_order_statuses
	 *
	 * @param string $status Order status.
	 */
	public function test_track_purchase_waits_until_an_unpaid_order_is_paid( string $status ): void {
		$queued = 0;
		add_filter(
			'pre_as_enqueue_async_action',
			function () use ( &$queued ) {
				++$queued;
				return 1;
			}
		);

		$order   = wc_create_order( array( 'status' => $status ) );
		$tracker = new RemoteConversionTracker(
			$this->createMock( WcsClient::class ),
			$this->createMock( ConversionEventLogger::class )
		);

		$tracker->track_purchase( $order->get_id() );

		$this->assertSame( 0, $queued );
		$this->assertSame(
			'',
			wc_get_order( $order->get_id() )->get_meta( RemoteConversionTracker::ORDER_CONVERSION_TRACKED_META_KEY, true )
		);

		$order->set_status( 'processing' );
		$order->save();
		$tracker->track_purchase( $order->get_id() );

		$this->assertSame( 1, $queued );
	}

	/**
	 * Statuses of orders that were not paid.
	 *
	 * @return array[]
	 */
	public function provide_unpaid_order_statuses(): array {
		return array(
			'failed'    => array( 'failed' ),
			'cancelled' => array( 'cancelled' ),
		);
	}
}
