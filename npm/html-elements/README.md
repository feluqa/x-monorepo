# @feluqa/html-elements

Browser-native custom elements and DOM helpers for Feluqa applications. The
package has no React, Inertia, or runtime package dependencies. Its first
published runtime slice contains `<feluqa-icon>`, text localization helpers,
native template repetition, semantic CSS tokens, and a Vite integration.

The package is currently private and marked planned. Package publication stays
gated while the remaining component authoring API and optional browser
features are implemented. React adapters and frontend production integration
are outside this package's scope.

## Vite integration

Install this package as a runtime dependency and Vite as a development
dependency. Use the package's Vite plugin as the only Feluqa plugin in a plain
HTML app:

```ts
import { defineConfig } from 'vite';
import feluqaHTML from '@feluqa/html-elements/vite';

export default defineConfig({
  plugins: [feluqaHTML({ viewDirs: ['resources/views'] })],
});
```

The plugin registers the core elements, imports the tokens, starts template
repetition, and enables Vite's manifest. It scans the Vite input graph and the
configured `.html` and `.php` view directories for static `<feluqa-icon>`
names. Add an `@feluqa/html-assets` development dependency when the app needs
icons outside the package's default sprite. The plugin accepts
`iconAllowList`, `preferredIconSet`, and `iconSets` for names supplied by
server data and set resolution.

```ts
feluqaHTML({
  viewDirs: ['resources/views'],
  iconAllowList: ['lucide/database'],
  preferredIconSet: 'lucide',
  iconSets: ['heroicons', 'heroicons-solid'],
});
```

The app uses one Vite build. The plugin emits the standard `.vite/manifest.json`
and `assets/feluqa-assets.json`. The latter maps stable icon names to the
generated sprite symbol and hashed sprite path.

## Explicit browser setup

For an application that does not use the Feluqa Vite plugin, load the package
sprite and manifest through the application's normal asset bundler, then
register explicitly:

```ts
import iconManifest from '@feluqa/html-elements/assets/feluqa-assets.json';
import iconSpriteUrl from '@feluqa/html-elements/assets/feluqa-icons.svg?url';
import { configureIconAssets, registerElements, FeluqaHTML } from '@feluqa/html-elements/register';

configureIconAssets(iconSpriteUrl, iconManifest);
registerElements();
FeluqaHTML.start(document);
```

Import `@feluqa/html-elements/tokens.css` when the app manages CSS imports
itself. Importing the package root, contracts, or token stylesheet never
registers a custom element.

## Icons

The default icon SVG files under `src/assets/default-icons/` are copied byte
for byte from `@feluqa/html-assets/icons/lucide/`. The package build checks
their provenance checksums, creates a deterministic SVG sprite, and includes
only the selected license notices. The default sprite contains a curated set
for common actions, status, navigation, and account UI.

Use a bare name for a preferred-set lookup or a qualified name to select a set
directly:

```html
<feluqa-icon name="home" aria-label="Home"></feluqa-icon>
<feluqa-icon name="heroicons/academic-cap" aria-label="Academic cap"></feluqa-icon>
<feluqa-icon name="check" decorative></feluqa-icon>
```

Named icons expose an accessible image name. Add `decorative` when the icon
adds no information beyond nearby text. Missing names use the included
`circle-question-mark` fallback. The host supports `--feluqa-icon-size` and
`--feluqa-icon-color` custom properties.

## Localization

Register locale catalogs and initialize them explicitly. Translation and
interpolation values are written with `textContent`:

```ts
import { initI18n, registerCatalog, setLocale } from '@feluqa/html-elements/i18n';

registerCatalog('en', { greeting: 'Hello, {name}!' });
registerCatalog('fr', { greeting: 'Bonjour, {name} !' });
initI18n(document);
setLocale('fr', document);
```

```html
<span data-feluqa-i18n-key="greeting" data-feluqa-i18n-values='{"name":"Ada"}'>Hello</span>
```

Plural messages use `Intl.PluralRules`; `formatNumber`, `formatDate`, and
`formatCurrency` expose locale-aware formatting. Missing translations restore
the source text. Catalog loading is explicit; import alone starts no request or
document-wide observer.

## Native template repetition

`FeluqaHTML.start(root)` processes inert JSON data scripts and matching native
`<template>` elements. Applications can send a replacement array with
`FeluqaHTML.setItems(root, key, items)`. Text bindings use
`data-feluqa-text="item.property"`; attributes use the documented
`data-feluqa-attr-*` allow-list. Values are not treated as HTML, CSS, selectors,
or executable code. Updates replace only nodes generated for that collection.

## Component contracts and development

The icon contract source lives next to its implementation in
`src/elements/icon.contract.json`. Generate its public contract with
`npm run contracts:generate`; `npm run typecheck` checks that generated output
is current and type-checks with strict compiler options. Run `npm run build` to
copy verified default icons, generate the sprite and notices, compile TypeScript,
and stage package assets. Source files remain formatted and readable; only the
SVG sprite and other build outputs are compact generated artifacts.
