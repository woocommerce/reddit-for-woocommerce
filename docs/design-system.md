# WordPress Design System tooling

Reddit for WooCommerce lints and builds its UI code against the [WordPress Design System](https://wordpress.github.io/gutenberg/?path=/docs/design-system-introduction--docs) (WPDS): the components in `@wordpress/ui` and the `--wpds-*` design tokens in `@wordpress/theme`.

This page covers how the repository is set up. For how to build UI with the design system, such as choosing and composing components, migrating from `@wordpress/components` and picking tokens, use the agent skills in `.ai/skills/` (also reachable through the `.claude/skills` symlink):

- [`wp-package-ui`](../.ai/skills/wp-package-ui/SKILL.md), with its [migration guide](../.ai/skills/wp-package-ui/references/migration.md).
- [`wp-package-theme`](../.ai/skills/wp-package-theme/SKILL.md), with its [token reference](../.ai/skills/wp-package-theme/references/tokens.md).

They are temporary copies of the skills planned to ship with `@wordpress/ui` and `@wordpress/theme`. Keep them unchanged so they can be swapped for the packaged ones, and note these differences in this repository:

- The skills name the ESLint rule `@wordpress/use-recommended-components`. Here it runs as `wpds/use-recommended-components` (see below), so look for that `ruleId` in probes and inventories.
- The repository already has a suppressions baseline, so skip the skills' steps for creating one.

## Components: `wpds/use-recommended-components`

The ESLint rule [`use-recommended-components`](https://github.com/WordPress/gutenberg/blob/trunk/packages/eslint-plugin/docs/rules/use-recommended-components.md) flags imports of components that WordPress no longer recommends, such as `Card`, `Flex` or `Notice` from `@wordpress/components`, and names the replacement. It also flags `@wordpress/ui` components that are not yet marked as ready to use.

- The rule runs as `wpds/use-recommended-components`. `@woocommerce/eslint-plugin` registers an older copy of `@wordpress/eslint-plugin` under the `@wordpress` name, so `eslint.config.js` takes this rule from the latest copy and registers it under its own name.
- Existing uses are recorded in `eslint-suppressions.json` ([ESLint bulk suppressions](https://eslint.org/docs/latest/use/suppressions)) as a count per file. Lint fails when a file has more uses than its count, so a file with no entry fails on its first use. Within a file that already has an entry, swapping one flagged component for another keeps the count the same and passes, so check the imports you add by hand.
- After you migrate a file, run `npm run lint:js:prune-suppressions` and commit the updated `eslint-suppressions.json`. Lint fails while the file still lists uses that no longer exist.
- Do not add new entries to the suppressions file to get a change through. Use the recommended component, or discuss the exception in the pull request.
- Which component replaces a flagged one, and how to migrate it, is covered by the `wp-package-ui` skill.

## Design tokens

`.stylelintrc.json` extends `@wordpress/stylelint-config/scss`, which turns on three token rules for every stylesheet:

- `plugin-wpds/no-unknown-ds-tokens`: every `--wpds-*` reference must be a real token.
- `plugin-wpds/no-token-fallback-values`: write `var(--wpds-dimension-gap-lg)`, not `var(--wpds-dimension-gap-lg, 16px)`.
- `plugin-wpds/no-setting-wpds-custom-properties`: do not define or override `--wpds-*` properties.

The fallback values are added at build time instead. `webpack.config.js` adds `postcss-ds-token-fallbacks` from `@wordpress/theme-build-tools` to the PostCSS step, so `var(--wpds-dimension-gap-lg)` ships as `var(--wpds-dimension-gap-lg, 16px)`.

## Versions

WordPress does not ship `@wordpress/ui`, `@wordpress/admin-ui` or `@wordpress/theme`, so we bundle them. They are pinned to exact versions from the same design system release, because each one depends on the others: `@wordpress/admin-ui` requires a matching `@wordpress/ui`, which requires a matching `@wordpress/theme`.

- `@wordpress/ui`
- `@wordpress/admin-ui`
- `@wordpress/theme`

Update these development dependencies in the same change, so the lint rules, the token list and the fallback values describe the release we bundle:

- `@wordpress/eslint-plugin`
- `@wordpress/stylelint-config`
- `@wordpress/theme-build-tools`

Also copy `packages/theme/docs/tokens.md` from the Gutenberg commit that the new `@wordpress/theme` was published from (its `gitHead` in `npm view @wordpress/theme@<version> gitHead`) to `.ai/skills/wp-package-theme/references/tokens.md`, unchanged. The npm package doesn't ship that file, and the skill's token list has to match the bundled release. The current copy is from `7f19202f61aeba8f4bdce892a1a0df485ad76e2b`, the commit published as `@wordpress/theme` 5.1.0.

After an update, run `npm run lint:js`, `npm run lint:css`, `npm run lint:js:prune-suppressions` and `npm run test:js`.

### One copy of `@wordpress/private-apis`

`@wordpress/private-apis` keeps a registry of locked objects in each copy, so an object locked by one copy cannot be unlocked by another. When the `@wordpress/*` packages in the tree resolve different copies, Jest suites can fail with "Cannot unlock an object that was not locked before". Whether they do depends on how npm happens to resolve the tree, so a passing test run does not prove there is only one copy. `npm run lint:private-apis` does: it follows Node's module resolution from every package that depends on `@wordpress/private-apis`, and fails when one loads a copy the overrides don't assign to it, or when the override is outside the range a bundled package asks for. The JavaScript unit tests workflow runs it.

The `overrides` entry in `package.json` makes the whole tree use the version the bundled packages require. Set it to the range the new `@wordpress/ui` asks for whenever you update the packages above.

The one exception that runs is `@automattic/tour-kit`, which `@woocommerce/components` pulls in. Its nested `@wordpress/components` 27.6.0 and `@wordpress/data` 9.28.0 use the opt-in text from the 0.x releases, which newer releases reject, so the override keeps them on 0.40.0. They share no locked objects with our code. The same two versions also sit under `@types/wordpress__blocks` and resolve 3.3.0 there, which is harmless because nothing loads the JavaScript inside a types package.

This only affects the npm tree. The production build loads `@wordpress/private-apis` from WordPress, and none of the bundled code calls it today. The Build workflow fails if that changes. A bundled package that starts opting in has to pass a module name that the oldest WordPress version the plugin supports accepts, so check that before allowing it.
