/**
 * The connect endpoint always returns Reddit Ads' register page, so any other
 * origin means the response was not built by this plugin's server.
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
