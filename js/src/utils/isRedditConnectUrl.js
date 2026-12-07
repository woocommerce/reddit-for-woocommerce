/**
 * The connect endpoint always returns Reddit Ads' register page. The trailing
 * slash ends the authority, so a match cannot carry userinfo, a port or
 * another host.
 */
const REDDIT_CONNECT_PREFIX = 'https://ads.reddit.com/';

/**
 * Check whether a URL returned by the connect endpoint is safe to navigate to.
 *
 * @param {*} url The URL returned by the `reddit/connect` endpoint.
 * @return {boolean} Whether the URL is on `https://ads.reddit.com`.
 */
export default function isRedditConnectUrl( url ) {
	return typeof url === 'string' && url.startsWith( REDDIT_CONNECT_PREFIX );
}
