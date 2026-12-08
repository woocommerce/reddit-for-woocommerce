// Fix "TextEncoder is not defined" issue caused by `@wordpress/sync`, a transitive
// dependency of `@woocommerce/data` -> `@wordpress/core-data`. jsdom doesn't provide
// TextEncoder/TextDecoder globally, unlike Node and browsers.
const { TextEncoder, TextDecoder } = require( 'util' );
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;

// Fix the "addEventListener is not a function" issue caused by `@wordpress/viewport`.
// Ref: https://github.com/WordPress/gutenberg/blob/%40wordpress/viewport%404.20.0/packages/viewport/src/listener.js#L44
const actualMatchMedia = global.window.matchMedia;

global.window.matchMedia = function ( mediaQueryString ) {
	const mediaQueryList = actualMatchMedia.call( this, mediaQueryString );
	mediaQueryList.addEventListener = mediaQueryList.addListener;
	return mediaQueryList;
};

// Fix "ResizeObserver is not defined" issue caused by `@floating-ui/dom`,
// which is one of `@wordpress/components`'s dependencies.
global.ResizeObserver = jest
	.fn()
	.mockName( 'ResizeObserver' )
	.mockImplementation( () => ( {
		observe: jest.fn().mockName( 'resizeObserver.observe' ),
		unobserve: jest.fn().mockName( 'resizeObserver.unobserve' ),
		disconnect: jest.fn().mockName( 'resizeObserver.disconnect' ),
	} ) );

// Fix "PointerEvent is not a constructor" caused by `@base-ui/react`, which the
// `@wordpress/ui` controls are built on and which dispatches PointerEvents on click.
// jsdom doesn't provide PointerEvent.
if ( ! global.window.PointerEvent ) {
	global.window.PointerEvent = class PointerEvent extends (
		global.window.MouseEvent
	) {};
}
