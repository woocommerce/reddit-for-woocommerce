/**
 * Internal dependencies
 */
import isRedditConnectUrl from './isRedditConnectUrl';

describe( 'isRedditConnectUrl', () => {
	test( 'Accepts the Reddit Ads register URL', () => {
		expect(
			isRedditConnectUrl(
				'https://ads.reddit.com/register/?utm_source=partnership&utm_name=woo_commerce&utm_term=woo_commerce&dest-ext=https%3A%2F%2Fwww.reddit.com%2Fapi%2Fv1%2Fauthorize%3Fclient_id%3Dabc'
			)
		).toBe( true );
	} );

	test.each( [
		[ 'undefined', undefined ],
		[ 'null', null ],
		[ 'an empty string', '' ],
		[ 'a relative path', '/wp-admin/undefined' ],
		[ 'a non-string value', { url: 'https://ads.reddit.com/register/' } ],
	] )( 'Rejects %s', ( _label, value ) => {
		expect( isRedditConnectUrl( value ) ).toBe( false );
	} );

	test.each( [
		[ 'plain HTTP', 'http://ads.reddit.com/register/' ],
		[ 'a javascript: URL', 'javascript:alert(1)' ],
		[
			'a look-alike host',
			'https://ads.reddit.com.evil.example/register/',
		],
		[
			'another host carrying the Reddit URL in its query',
			'https://evil.example/?https://ads.reddit.com',
		],
		[ 'another Reddit host', 'https://www.reddit.com/' ],
		[ 'an explicit port', 'https://ads.reddit.com:8443/register/' ],
		[ 'userinfo', 'https://user@ads.reddit.com/register/' ],
		[ 'userinfo with password', 'https://user:pass@ads.reddit.com/' ],
	] )( 'Rejects %s', ( _label, value ) => {
		expect( isRedditConnectUrl( value ) ).toBe( false );
	} );
} );
