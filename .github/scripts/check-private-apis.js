/**
 * Fails when a package in package-lock.json loads a copy of
 * `@wordpress/private-apis` that the `overrides` in package.json don't assign
 * to it, or when the override is outside the range a bundled design system
 * package asks for.
 *
 * Each copy on disk is a separate module with its own registry of locked
 * objects, so the check follows Node's module resolution from every package
 * that depends on `@wordpress/private-apis` and compares the copy it loads
 * with the one the overrides assign to it. Jest does not reliably catch a
 * second copy: whether the suites fail depends on how npm resolves the tree.
 * See docs/design-system.md.
 */
const semver = require( 'semver' );
const pkg = require( '../../package.json' );
const lockPackages = require( '../../package-lock.json' ).packages;

const NAME = '@wordpress/private-apis';
const ROOT_PATH = `node_modules/${ NAME }`;
const BUNDLED = [ '@wordpress/ui', '@wordpress/admin-ui', '@wordpress/theme' ];

const overrides = pkg.overrides || {};
const wanted = overrides[ NAME ];
const errors = [];

if ( typeof wanted !== 'string' ) {
	errors.push( `package.json has no "overrides" entry for ${ NAME }.` );
}

// Splits an override key such as `@wordpress/data@9.28.0` into its name and
// optional version range.
const parseSelector = ( key ) => {
	const at = key.lastIndexOf( '@' );
	return at > 0
		? { name: key.slice( 0, at ), range: key.slice( at + 1 ) }
		: { name: key, range: null };
};

// `node_modules/a/node_modules/@s/b` -> `@s/b`; the root package is ''.
const packageName = ( path ) => {
	const index = path.lastIndexOf( 'node_modules/' );
	return index === -1 ? '' : path.slice( index + 'node_modules/'.length );
};

const matches = ( selector, path ) => {
	const entry = lockPackages[ path ];
	return (
		packageName( path ) === selector.name &&
		( ! selector.range ||
			semver.satisfies( entry?.version || '', selector.range ) )
	);
};

// Scoped exceptions: { "<ancestor>": { "<consumer>[@<range>]": { NAME: "<version>" } } }.
// Any other nesting of NAME is reported rather than guessed at.
const exceptions = [];
for ( const [ ancestorKey, rule ] of Object.entries( overrides ) ) {
	if ( ! rule || typeof rule !== 'object' ) {
		continue;
	}
	for ( const [ consumerKey, nested ] of Object.entries( rule ) ) {
		if ( consumerKey === NAME ) {
			errors.push(
				`Override "${ ancestorKey }" > "${ NAME }" has no consumer selector; name the package that needs the other copy.`
			);
		} else if ( nested && typeof nested === 'object' && NAME in nested ) {
			exceptions.push( {
				ancestor: parseSelector( ancestorKey ),
				consumer: parseSelector( consumerKey ),
				version: nested[ NAME ],
			} );
		}
	}
}

// `node_modules/a/node_modules/@s/b` -> `node_modules/a`.
const parentPath = ( path ) => {
	const index = path.lastIndexOf( '/node_modules/' );
	return index === -1 ? '' : path.slice( 0, index );
};

// Node's lookup: the nearest `node_modules/<dep>` walking up from `from`.
const resolve = ( from, dep ) => {
	let base = from;
	for (;;) {
		const candidate = base
			? `${ base }/node_modules/${ dep }`
			: `node_modules/${ dep }`;
		if ( lockPackages[ candidate ] ) {
			return candidate;
		}
		if ( ! base ) {
			return null;
		}
		base = parentPath( base );
	}
};

const dependencyNames = ( entry ) =>
	Object.keys( {
		...entry.dependencies,
		...entry.optionalDependencies,
		...entry.peerDependencies,
	} );

// Every package reachable from `start` through resolved dependencies.
const subtree = ( start ) => {
	const seen = new Set( [ start ] );
	const queue = [ start ];
	while ( queue.length ) {
		const path = queue.shift();
		for ( const dep of dependencyNames( lockPackages[ path ] ) ) {
			const target = resolve( path, dep );
			if ( target && ! seen.has( target ) ) {
				seen.add( target );
				queue.push( target );
			}
		}
	}
	return seen;
};

// For each exception, the consumers it covers, grouped by ancestor install.
const covered = new Map();
for ( const exception of exceptions ) {
	for ( const path of Object.keys( lockPackages ) ) {
		if ( ! path || ! matches( exception.ancestor, path ) ) {
			continue;
		}
		const group = [ ...subtree( path ) ].filter( ( consumer ) =>
			matches( exception.consumer, consumer )
		);
		for ( const consumer of group ) {
			covered.set( consumer, { exception, install: path } );
		}
	}
}

const usedCopies = new Set();
const exceptionCopies = new Map();

for ( const [ path, entry ] of Object.entries( lockPackages ) ) {
	if ( ! dependencyNames( entry ).includes( NAME ) ) {
		continue;
	}

	const label = path || 'package.json';
	const copy = resolve( path, NAME );
	if ( ! copy ) {
		errors.push( `${ label } depends on ${ NAME } but no copy resolves.` );
		continue;
	}
	usedCopies.add( copy );

	const version = lockPackages[ copy ].version;
	const cover = covered.get( path );

	if ( ! cover ) {
		if ( copy !== ROOT_PATH || version !== wanted ) {
			errors.push(
				`${ label } loads ${ copy } (${ version }); it should load ${ ROOT_PATH } (${ wanted }).`
			);
		}
		continue;
	}

	if ( version !== cover.exception.version ) {
		errors.push(
			`${ label } loads ${ copy } (${ version }); its override assigns ${ cover.exception.version }.`
		);
		continue;
	}

	// Consumers covered by the same exception inside one install of its
	// ancestor share a single copy.
	const key = `${ cover.install }\n${ cover.exception.version }`;
	const shared = exceptionCopies.get( key );
	if ( shared && shared !== copy ) {
		errors.push(
			`${ label } loads ${ copy }, but other packages under ${ cover.install } load ${ shared }.`
		);
	} else {
		exceptionCopies.set( key, copy );
	}
}

for ( const path of Object.keys( lockPackages ) ) {
	if (
		( path === ROOT_PATH || path.endsWith( `/${ ROOT_PATH }` ) ) &&
		! usedCopies.has( path )
	) {
		errors.push( `${ path } is a copy no package loads.` );
	}
}

for ( const name of BUNDLED ) {
	const range =
		lockPackages[ `node_modules/${ name }` ]?.dependencies?.[ NAME ];

	if (
		range &&
		typeof wanted === 'string' &&
		! semver.satisfies( wanted, range )
	) {
		errors.push(
			`${ name } requires ${ NAME } ${ range }, but the override is ${ wanted }.`
		);
	}
}

if ( errors.length ) {
	// eslint-disable-next-line no-console
	console.error(
		[
			`package-lock.json does not resolve a single ${ NAME }:`,
			...errors.map( ( error ) => `- ${ error }` ),
			'Update the override with the bundled packages. See docs/design-system.md.',
		].join( '\n' )
	);
	process.exit( 1 );
}
