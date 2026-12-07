/**
 * Fails when package-lock.json holds a copy of `@wordpress/private-apis` that
 * the `overrides` in package.json don't account for, or when the override is
 * outside the range a bundled design system package asks for.
 *
 * Jest does not reliably catch a second copy: whether the suites fail depends
 * on how npm resolves the tree. See docs/design-system.md.
 */
const semver = require( 'semver' );
const pkg = require( '../../package.json' );
const lockPackages = require( '../../package-lock.json' ).packages;

const NAME = '@wordpress/private-apis';
const BUNDLED = [ '@wordpress/ui', '@wordpress/admin-ui', '@wordpress/theme' ];

const overrides = pkg.overrides || {};
const wanted = overrides[ NAME ];
const errors = [];

if ( typeof wanted !== 'string' ) {
	errors.push( `package.json has no "overrides" entry for ${ NAME }.` );
}

// Scoped exceptions look like { "<parent>": { "<child>@<version>": { NAME: "<version>" } } }.
// Collect, per top-level parent, the versions its subtree may keep.
const collectVersions = ( rule, versions ) => {
	for ( const [ key, value ] of Object.entries( rule ) ) {
		if ( key === NAME && typeof value === 'string' ) {
			versions.add( value );
		} else if ( value && typeof value === 'object' ) {
			collectVersions( value, versions );
		}
	}
	return versions;
};

const exceptions = Object.entries( overrides )
	.filter( ( [ , rule ] ) => rule && typeof rule === 'object' )
	.map( ( [ parent, rule ] ) => [
		parent,
		collectVersions( rule, new Set() ),
	] )
	.filter( ( [ , versions ] ) => versions.size > 0 );

const ROOT_PATH = `node_modules/${ NAME }`;

if ( lockPackages[ ROOT_PATH ]?.version !== wanted ) {
	errors.push(
		`${ ROOT_PATH } is ${ lockPackages[ ROOT_PATH ]?.version }; the override in package.json is ${ wanted }.`
	);
}

// The install path of the excepted parent that contains `path`, if any. npm can
// nest that parent under another package, so match it at any depth.
const exceptionInstall = ( path, version ) => {
	for ( const [ parent, versions ] of exceptions ) {
		const marker = `node_modules/${ parent }/`;
		const index = path.lastIndexOf( marker );
		if (
			index !== -1 &&
			( index === 0 || path[ index - 1 ] === '/' ) &&
			versions.has( version )
		) {
			return path.slice( 0, index + marker.length );
		}
	}
	return null;
};

// Each nested copy is a separate module instance with its own registry of
// locked objects, even when its version matches the root copy. An excepted
// parent may keep one copy of its own, but not two.
const exceptionCopies = new Map();

for ( const [ path, { version } ] of Object.entries( lockPackages ) ) {
	if ( path === ROOT_PATH || ! path.endsWith( `/${ ROOT_PATH }` ) ) {
		continue;
	}

	const install = exceptionInstall( path, version );

	if ( ! install ) {
		errors.push(
			`${ path } is a second copy (${ version }); only the copy at ${ ROOT_PATH } should exist.`
		);
	} else if ( exceptionCopies.has( install ) ) {
		errors.push(
			`${ path } is a second copy under ${ install }; ${ exceptionCopies.get(
				install
			) } already exists.`
		);
	} else {
		exceptionCopies.set( install, path );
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
