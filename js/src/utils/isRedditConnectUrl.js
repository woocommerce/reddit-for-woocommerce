/**
 * The connect flow always starts on Reddit Ads' register page, which the
 * server builds with this fixed origin. Anything else in the connect
 * response is unexpected, so the browser should not navigate to it.
 */
const REDDIT_CONNECT_ORIGIN = 'https://ads.reddit.com';

/**
 * Check whether a URL returned by the connect endpoint is safe to navigate to.
 *
 * @param {*} url The URL returned by the `reddit/connect` endpoint.
 * @return {boolean} Whether the URL is an absolute `https://ads.reddit.com` URL without credentials.
 */
export default function isRedditConnectUrl( url ) {
	if ( typeof url !== 'string' ) {
		return false;
	}

	let parsed;
	try {
		parsed = new URL( url );
	} catch {
		return false;
	}

	return (
		parsed.origin === REDDIT_CONNECT_ORIGIN &&
		parsed.username === '' &&
		parsed.password === ''
	);
}
