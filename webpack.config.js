const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );
const { hasArgInCLI } = require( '@wordpress/scripts/utils' );
const WooCommerceDependencyExtractionWebpackPlugin = require( '@woocommerce/dependency-extraction-webpack-plugin' );
const MiniCSSExtractPlugin = require( 'mini-css-extract-plugin' );

const ReactRefreshWebpackPlugin = require( '@pmmmwh/react-refresh-webpack-plugin' );
const path = require( 'path' );

const isProduction = process.env.NODE_ENV === 'production';
const hasReactFastRefresh = hasArgInCLI( '--hot' ) && ! isProduction;

const exceptSVGAndPNGRule = ( rule ) => {
	return ! rule.test.toString().match( /svg|png/i );
};

// WordPress Design System packages bundled into our scripts instead of loaded from
// WordPress: WordPress 7.0 registers no script for any of them, so externalizing one
// would add a script dependency that WordPress 7.0 cannot load.
const BUNDLED_WPDS_PACKAGES = [
	'@wordpress/admin-ui',
	'@wordpress/react-inert-value',
	'@wordpress/style-runtime',
	'@wordpress/theme',
	'@wordpress/ui',
];

// Modules of the bundled design system packages, plus `@base-ui`, which
// `@wordpress/ui` builds on (not a `@wordpress/` package, so never externalized).
const WPDS_CHUNK_TEST = new RegExp(
	`[\\\\/]node_modules[\\\\/](${ [ '@base-ui', ...BUNDLED_WPDS_PACKAGES ]
		.map( ( name ) => name.replace( '/', '[\\\\/]' ) )
		.join( '|' ) })[\\\\/]`
);

const webpackConfig = {
	...defaultConfig,
	module: {
		...defaultConfig.module,
		// Expose image assets as files.
		rules: [
			// Remove `@wordpress/` rules for SVGs.
			...defaultConfig.module.rules.filter( exceptSVGAndPNGRule ),
			{
				test: /\.(svg|png|jpe?g|gif)$/i,
				type: 'asset/resource',
				generator: {
					filename: 'images/[path][name][ext]',
				},
			},
			// Fix module not found problem for `process/browser`.
			// Ref: https://webpack.js.org/configuration/module/#resolvefullyspecified
			{
				test: /\.m?js$/,
				resolve: { fullySpecified: false },
			},
		],
	},
	resolve: {
		...defaultConfig.resolve,
		alias: {
			'~': path.join( __dirname, 'js/src' ),
		},
		fallback: {
			/**
			 * Automatic polyfills for native node.js modules were removed from webpack v5.
			 * And `postcss` requires the `path` module, so here needs a polyfill.
			 */
			path: require.resolve( 'path-browserify' ),
		},
	},
	plugins: [
		...defaultConfig.plugins.filter( ( plugin ) => {
			const filteredPlugins = [
				// Filter WP/DEWP, as we will replace it with WC one.
				'DependencyExtractionWebpackPlugin',
				/**
				 * We don't use block.json to build the client files.
				 * And CopyPlugin will cause any changes to files in the '<rootDir>/src' folder
				 * to trigger an unwanted webpack rebuild.
				 *
				 * Ref:
				 * - https://github.com/WordPress/gutenberg/tree/%40wordpress/scripts%4022.1.0/packages/scripts#default-webpack-config
				 * - https://github.com/WordPress/gutenberg/blob/%40wordpress/scripts%4022.1.0/packages/scripts/config/webpack.config.js#L232-L240
				 */
				'MiniCssExtractPlugin',
				'ReactRefreshPlugin',
			];
			return ! filteredPlugins.includes( plugin.constructor.name );
		} ),
		new WooCommerceDependencyExtractionWebpackPlugin( {
			externalizedReport:
				! hasReactFastRefresh && '../../.externalized.json',
			requestToExternal: ( request ) => {
				if ( request.startsWith( '@wordpress/dataviews' ) ) {
					return null;
				}

				if (
					BUNDLED_WPDS_PACKAGES.some(
						( name ) =>
							request === name ||
							request.startsWith( `${ name }/` )
					)
				) {
					return null;
				}
			},
		} ),
		new MiniCSSExtractPlugin( {
			filename: '[name].css',
			chunkFilename: '[name].css?ver=[chunkhash]',
		} ),
	],
	entry: () => ( {
		...defaultConfig.entry(),
		tracking: path.resolve( process.cwd(), 'js/src/tracking', 'index.js' ),
		'order-attribution': path.resolve(
			process.cwd(),
			'js/src/meta-boxes/order-attribution',
			'index.js'
		),
		'channel-visibility-meta-box': path.resolve(
			process.cwd(),
			'js/src/meta-boxes/channel-visibility',
			'index.js'
		),
	} ),
	output: {
		...defaultConfig.output,
		path: path.resolve( process.cwd(), 'js/build' ),
		chunkFilename: '[name].js?ver=[chunkhash]',
	},
	optimization: {
		...defaultConfig.optimization,
		splitChunks: {
			...defaultConfig.optimization.splitChunks,
			cacheGroups: {
				...defaultConfig.optimization.splitChunks.cacheGroups,
				vendors: {
					name: 'vendors',
					test: /([\\/])node_modules\1/,
				},
				// Keep the bundled design system packages out of `vendors`, which the
				// meta boxes on the product and order edit screens load. Only the chunks
				// that use them (the Settings page) load this one.
				wpds: {
					name: 'wpds',
					priority: 10,
					test: WPDS_CHUNK_TEST,
				},
				commons: {
					name: 'commons',
					test( { resource } ) {
						return /([\\/])js\1src\1(components|data|hooks|images|utils)\1/.test(
							resource
						);
					},
				},
			},
		},
	},
};

if ( hasReactFastRefresh ) {
	/**
	 * If the development environment uses HTTPS,
	 * it will fail when first connecting to webpack dev server,
	 * so turn off the `overlay` option here.
	 * Ref: https://github.com/pmmmwh/react-refresh-webpack-plugin/blob/v0.5.4/docs/TROUBLESHOOTING.md#component-not-updating-with-bundle-splitting-techniques
	 */
	webpackConfig.plugins.push(
		new ReactRefreshWebpackPlugin( { overlay: false } )
	);

	webpackConfig.optimization = {
		...webpackConfig.optimization,
		// With multiple entries, it will need a webpack runtime to be shared
		// for all generated chunks when enabling Fast Refresh.
		runtimeChunk: 'single',
	};
}

const sassTest = /\.(sc|sa)ss$/;
const updatedSassOptions = {
	sourceMap: ! isProduction,
	sassOptions: {
		loadPaths: [ 'js/src/css/' ],
	},
	additionalData:
		'@use "sass:color" as sassColor;' +
		'@use "abstracts/colors" as colors;' +
		'@use "abstracts/variables" as variables;' +
		'@use "abstracts/mixins" as mixins;' +
		'@use "@wordpress/base-styles/colors" as wpColors;' +
		'@use "@wordpress/base-styles/variables" as wpVariables;' +
		'@use "@wordpress/base-styles/mixins" as wpMixins;' +
		'@use "@wordpress/base-styles/breakpoints" as wpBreakpoints;',
};

// Update sass-loader config to prepend imports automatically
// like wc-admin, without rebuilding entire Rule config
webpackConfig.module.rules.forEach( ( { test, use }, ruleIndex ) => {
	if ( test.toString() === sassTest.toString() ) {
		use.forEach( ( { loader }, loaderIndex ) => {
			if ( loader === require.resolve( 'sass-loader' ) ) {
				webpackConfig.module.rules[ ruleIndex ].use[
					loaderIndex
				].options = updatedSassOptions;
			}
		} );
	}
} );

// Give every WordPress Design System token (`var(--wpds-*)`) in our styles its
// fallback value at build time, so styles still work where no token stylesheet is
// loaded. Stylelint's `plugin-wpds/no-token-fallback-values` rule rejects fallbacks
// written by hand. The wp-scripts CSS, PCSS and SCSS rules share one PostCSS options
// object, so the plugin is added once and covers all three.
// Ref: https://github.com/WordPress/gutenberg/tree/trunk/packages/theme-build-tools
const {
	default: dsTokenFallbacks,
} = require( '@wordpress/theme-build-tools/postcss-plugins/postcss-ds-token-fallbacks' );

webpackConfig.module.rules.forEach( ( { use } ) => {
	if ( ! Array.isArray( use ) ) {
		return;
	}
	use.forEach( ( { loader, options } ) => {
		const plugins = options?.postcssOptions?.plugins;
		if (
			/[\\/]postcss-loader[\\/]/.test( loader ) &&
			Array.isArray( plugins ) &&
			! plugins.some(
				( plugin ) =>
					plugin.postcssPlugin === 'postcss-ds-token-fallbacks'
			)
		) {
			// Replace the array rather than mutating it: in development builds it is
			// the `@wordpress/postcss-plugins-preset` module's own export.
			options.postcssOptions.plugins = [ dsTokenFallbacks(), ...plugins ];
		}
	} );
} );

module.exports = webpackConfig;
