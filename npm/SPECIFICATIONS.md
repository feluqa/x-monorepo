# Feluqa npm packages

**Status:** Proposed package boundaries

This document defines the npm package boundaries for Feluqa's browser
components. It keeps related browser capabilities together and creates an npm
package only when it has a distinct public API, release lifecycle, or consumer.

## Packages

| Package | Owns | Depends on |
| --- | --- | --- |
| `@feluqa/html-assets` | Source catalogs for icons, illustrations, and fonts; provenance and build-time asset selection | Build-time tools and asset metadata |
| `@feluqa/html-elements` | Browser runtime, native HTML enhancements, localization, icon and illustration elements, tokens, and reusable elements | Browser platform APIs at runtime; selected assets from `@feluqa/html-assets` when built |
| `@feluqa/html-blocks` | Reusable page and section compositions for applications and the future website builder | `@feluqa/html-elements` |

There is no separate `html-core` or `html-extension` npm package. Runtime
helpers and localization live inside `html-elements` in internal areas such as
`src/core/` and `src/i18n/`. Icons, illustrations, and fonts share a distinct
asset package because each needs source provenance and build-time selection;
browser elements that display them remain in `html-elements`.

`@feluqa/frontend` remains the React and Inertia application frontend. It may
share component meanings, localization catalogs, icon names, and design tokens
with the HTML packages, but it owns React rendering and application state.
Importing an HTML contract must not register custom elements as a side effect.

## Dependency direction

```text
@feluqa/html-blocks ---> @feluqa/html-elements <--- @feluqa/frontend
                                  ^
                                  | build-time asset selection
                           @feluqa/html-assets
```

`@feluqa/html-assets` is a build-time asset source, not a required browser
JavaScript runtime dependency. `@feluqa/html-elements` ships a compact, curated
default sprite for common Feluqa UI icons. Its package build selects those
vectors from the icon catalog and includes the sprite as a package asset;
applications using only these icons do not need a direct
`@feluqa/html-assets` dependency. An application build may select additional
icons, illustrations, and fonts and emit only those assets plus a manifest into
its public assets. Those files are served at runtime; the runtime must not
bundle the source catalogs into JavaScript. Applications with server-provided
asset names declare an allow-list for the build. Shipping a complete catalog is
an explicit opt-in.

The frontend consumes shared definitions through explicit exports or generated
artifacts. The HTML packages do not import React, Inertia, UI-SDK, or the Go
framework. The Go framework may refer to stable component contract IDs, but it
does not depend on npm source.

## Vite and browser asset delivery

Vite is Feluqa's default integration for application builds that use
`@feluqa/frontend`. It is the recommended route for resolving npm imports,
loading element registration explicitly, and generating the selected icon
sprite and manifest from `@feluqa/html-assets`. The Vite integration must
support explicit allow-lists for icon, illustration, and font names supplied
by server data and emit only selected assets by default.

Vite is a build-time integration, not a runtime requirement of
`@feluqa/html-elements`. The browser package remains usable as native ES modules
when an application has already generated and configured its assets. A
standalone asset build command or another bundler may produce the same sprite
and manifest contract. Do not require every consumer to ship full asset
catalogs or to adopt Vite merely to render HTML elements.

The default Feluqa Vite integration should make the common case direct: import
the HTML runtime and use
`<feluqa-icon name="search"></feluqa-icon>` for a built-in icon. Vite can set
the preferred icon set and the ordered sets included in the build. For
additional catalog icons, the plugin resolves used names, emits the selected
sprite, and supplies its URL to the runtime. Dynamic icon names require a
declared allow-list. Missing names use the runtime's built-in fallback icon.

The built-in sprite is part of the `@feluqa/html-elements` package and is
available without application-level icon configuration. The application Vite
plugin handles only additional catalog icons and merges their generated sprite
and manifest with the built-in icon registry.

### Feluqa application configuration

`feluqa new --web` generates a working Vite config without requiring an asset
catalog dependency. The `inertiaContract` value is the frontend wire contract
version, not the npm package version or icon schema version. The starter uses
the contract version required by its installed `@feluqa/frontend` release:

```ts
import { defineConfig } from 'vite'
import feluqa from '@feluqa/frontend/vite'

export default defineConfig({
  plugins: [feluqa({
    pages: 'resources/js/pages',
    inertiaContract: 2,
    outDir: 'public/build',
  })],
  server: { host: 'localhost', port: 5173, strictPort: true },
})
```

This plugin discovers application pages and declared frontend extensions,
builds the React/Inertia entry and styles, validates the Inertia contract, and
writes Vite's `manifest.json` plus hashed application assets to `outDir`. The
starter does not install the full `@feluqa/html-assets` catalog by default.

When an application uses Feluqa browser elements, it adds
`@feluqa/html-elements` as a runtime dependency and registers the elements
explicitly from its application entry:

```ts
import '@feluqa/html-elements/register'
import '@feluqa/html-elements/styles.css'
```

The registration entry is the documented side-effect boundary; importing
contracts or types alone does not register custom elements. The package
contains the compact default icon sprite, including the unresolved-icon
fallback. Applications that need extra catalog artwork add
`@feluqa/html-assets` as a development/build dependency and declare the assets
used by static source or dynamic server data:

```ts
export default defineConfig({
  plugins: [feluqa({
    pages: 'resources/js/pages',
    inertiaContract: 2,
    outDir: 'public/build',
    assets: {
      icons: {
        sets: ['feluqa', 'lucide'],
        include: ['home', 'search', 'lucide/scan-search'],
      },
      illustrations: ['empty-state/no-results'],
      fonts: ['inter/latin'],
    },
  })],
})
```

This `assets` block defines the required public Vite API for the asset
integration. `sets` declares icon-set availability and lookup order; the first
set is the default for bare names. Static references are discovered from
application sources, while `include` is the explicit allow-list for names that
arrive from the server. The same rule applies to dynamic illustration and font
names. An app using only built-in Feluqa icons omits this block and does not
install the large catalog package. The Vite integration must implement this
option before a starter or release recommends it.

The frontend Vite plugin and asset source cooperate in one Vite build and share
one `outDir`; apps do not create a second build or copy catalog files by hand.
The build emits Vite's standard `manifest.json`, the selected icon sprite, and
only selected illustration and font files. Every emitted filename is
content-hashed. A generated `feluqa-assets.json` maps logical asset IDs to
those files for the backend asset resolver; it is server-side build metadata,
not a URL each HTML fragment constructs. The frontend entry receives the same
asset map for client-rendered components. The server injects the deployment's
build ID into the root page and includes it in partial-response protocol
metadata; fragments carry only logical asset names. Inertia's asset-version
check or the equivalent host protocol detects a build mismatch. The frontend
reloads or refreshes the asset context before installing mismatched partial
content. The complete build output therefore
contains the normal React/CSS chunks, Vite manifest, asset map, selected SVG
sprite, selected illustration files, and selected font files, with no unused
catalog payload.

The build emits content-addressed URLs for asset files and immutable cache
headers. The server owns asset URL resolution: it injects one build identifier
into the application shell, then resolves logical asset names through that
build's manifest. Server-rendered fragments and htmx/Inertia partial responses
carry logical names or the build identifier, never independently guessed
manifest hashes. A partial rendered for a different build identifier triggers
a full page reload or a controlled asset-context refresh before its markup is
installed. Keep old hashed asset files available for cached pages and
in-flight responses.

## Shared component contract

Each element implemented by both HTML and React has one canonical,
machine-readable contract. It defines the shared observable behavior, not a
renderer or class hierarchy. Elements implemented by only one renderer keep
their own focused API documentation without a speculative cross-renderer
contract.

The contract is a versioned JSON artifact validated against a checked-in JSON
Schema. Keep the first contract intentionally small: stable ID and version,
purpose, public attributes/properties and defaults, emitted events when
present, and essential accessibility behavior. Add fields only when a real
shared component needs them. CI generates TypeScript types consumed by
`@feluqa/frontend` and runs focused shared fixtures against HTML and React
adapters only for components implemented by both. Fixtures assert observable
defaults, supported attributes, events, and accessibility behavior; they do
not encode internal rendering or every implementation detail. Contract edits
update the fixtures and generated artifacts in the same change.

The HTML element catalogue includes bounded, one-way repetition by enhancing
native `<template>` elements. The runtime clones their contents into the
parent, so repeated nodes remain valid for list, select, and table content
models. It renders supplied data; it is not a template language or application
state system.

The `@feluqa/html-assets` catalog currently contains 7,688 SVG files in the
monorepo source tree. Its exact count is generated from the assets and is not a
stable public API. Icon identifiers, source collection, and license/provenance
metadata must be recorded per asset or source group before publication.

Contracts and tokens must be importable without loading element registration.
Registration is explicit. Do not make importing a package entry point mutate
the global custom-elements registry unless that entry point is explicitly
documented as the registration entry point.

## Localization contract

Basic element and page text uses browser-native language metadata and a small
Feluqa helper. The document's `lang` attribute is the active language source;
the helper can accept an explicit locale when an application needs to control
it. Updating the active locale refreshes registered text nodes without owning
application state or introducing a rendering framework.

Prefer stable message keys backed by locale catalogs, including in simple
examples:

```html
<span data-feluqa-i18n-key="greeting">You</span>
```

The helper selects the best exact or base-language match, then falls back to
the source text already in the element. It writes plain text, never parses
translations as HTML. `lang` and `dir` remain standard HTML attributes; the
helper does not infer layout direction from translated text.

Inline dictionaries remain an optional escape hatch for tiny, self-contained
labels, but are discouraged in application templates because HTML and JSON
escaping interact. Their serialized JSON value is limited to 4 KiB in UTF-8.
Build integrations reject larger attributes with the element location; the
browser runtime also rejects them, leaves source text unchanged, and emits
`feluqa:i18n-error`. Prefer message keys and locale catalogs for production
content. If inline JSON is unavoidable, generate and HTML-escape it rather than
hand-authoring nested quotes.

Repeated or longer translations belong in locale catalogs referenced by a
stable message key, rather than repeated inline JSON. The runtime should expose
a small API to register or load catalogs and update the active locale. Catalog
loading is explicit and may be lazy; no network request or global observer is
started merely by importing the package.

Plural messages use locale-aware categories selected through
`Intl.PluralRules`, not English singular/plural assumptions. The message data
can provide category variants per locale, for example:

```html
<span data-feluqa-i18n-key="inbox.items" data-feluqa-i18n-count="3">3 items</span>
```

The locale catalog supplies plural categories for each message key:

```json
{
  "en": {
    "inbox.items": {
      "one": "{count} item",
      "other": "{count} items"
    }
  },
  "fr": {
    "inbox.items": {
      "one": "{count} élément",
      "other": "{count} éléments"
    }
  },
  "ar": {
    "inbox.items": {
      "zero": "لا توجد عناصر",
      "one": "عنصر واحد",
      "two": "عنصران",
      "few": "{count} عناصر",
      "many": "{count} عنصرًا",
      "other": "{count} عنصر"
    }
  }
}
```

The selected message may interpolate named scalar values as text. Number,
date, and currency formatting use `Intl` formatters. Do not concatenate
sentence fragments to handle grammar. Complex select/gender messages and a
full ICU MessageFormat parser are out of the initial scope; add them only with
a defined catalog format and concrete use cases. Missing locales or plural
categories fall back predictably to `other`, then to source text.

## Licensing and third-party code

Feluqa-authored code uses EPL-2.0. Third-party source keeps the license and
notices required for that source; package-level licensing does not relicense
vendored code. Review provenance, license, and notices before importing code
or generated assets.

## Release boundary

Each published npm package has its own version and release destination in its
`package.json` Feluqa metadata. The monorepo directory is the source location;
`feluqa.repo` identifies the destination repository. Package documentation
must explain the package's public exports and installation without requiring
knowledge of the monorepo layout.

At the npm root, `name` and `description` retain their standard npm string
values. In the nested `feluqa` object, `name` and `description` are localized
text maps keyed by BCP 47 locale tags (for example `en` and `fr`); `icon` and
`status` also belong only under `feluqa`. The English locale is the metadata
fallback. Website rendering selects the best locale match and falls back to
English when a translation is not present.

`package.json` remains valid npm metadata: standard npm fields stay at the
root, and Feluqa-specific fields live only under `feluqa`. The custom
`feluqa` object is permitted package metadata and must not be treated as an
invalid npm `type` value or copied into npm's standard `type` field. Feluqa
publication and audit commands validate the standard package fields and the
Feluqa object against their respective schemas; they must preserve Feluqa
metadata instead of rewriting or stripping it. CI validates manifests against
the pinned npm package schema and Feluqa schema, then checks that packing and
metadata inspection retain the Feluqa object.

```json
{
  "name": "@feluqa/html-assets",
  "description": "Icons, illustrations, and fonts for Feluqa applications.",
  "feluqa": {
    "$schema": "https://feluqa.com/schema/package.json",
    "name": { "en": "HTML assets", "fr": "Ressources HTML" },
    "description": {
      "en": "Icons, illustrations, and fonts for Feluqa applications.",
      "fr": "Icônes, illustrations et polices pour les applications Feluqa."
    },
    "icon": "lucide/shapes",
    "status": "planned"
  }
}
```

## @feluqa/html-elements

`@feluqa/html-elements` is Feluqa's browser-native component package. It
provides accessible HTML enhancements and reusable elements for plain HTML
applications. It does not require React, Inertia, Lit, or a separate runtime
package.

### Package contents

Keep one npm package with source areas organized by responsibility:

```text
src/
  core/       DOM-safe helpers, registration, lifecycle, shared contracts
  i18n/       locale selection, catalogs, text and plural message updates
  icons/      icon element and runtime lookup for generated icon assets
  elements/   buttons, fields, selects, dialogs, tabs, badges, and others
  tokens/     semantic CSS tokens and theme styles
```

These are directories within one package, not separately versioned npm
packages. `html-core` and `html-extension` are not package boundaries. The
separate `@feluqa/html-assets` package owns the large SVG source catalog and build-time
asset generator; this package owns the `<feluqa-icon>` browser element. Keep
Markdown rendering and diagram support out of the core browser entry point; if
included, expose them as optional features so ordinary element users do not
load their parsers.

### Browser behavior

- Prefer native controls and browser semantics. Custom elements compose or
  enhance native elements where needed.
- Keep browser-owned behavior in the browser. Do not reproduce React's page
  renderer, component scheduler, or application state layer.
- Use explicit package entry points for contracts, CSS, and custom-element
  registration. Importing contracts or tokens must not register elements.
- Use safe DOM operations and text nodes. Do not put translations, user data,
  or parser output into `innerHTML`.
- Keep light DOM as the default. Use Shadow DOM only when it solves a concrete
  isolation problem and the element documents its parts and CSS hooks.
- Preserve keyboard behavior, focus, accessible names and states, form
  semantics, RTL direction, reduced motion, forced colors, and zoom.
- Do not require Lit or copy Lit's reactive element lifecycle. A small DOM
  template helper may be considered only if it solves a demonstrated authoring
  need and does not introduce a reactive rendering system.

### Naming and framework interoperability

- Every public Feluqa autonomous custom element uses the `feluqa-` tag
  namespace, for example `<feluqa-icon>`. Do not publish generic names such as
  `<svg-icon>` that can collide in the page-wide custom-element registry.
- Every Feluqa-owned HTML data attribute uses the `data-feluqa-` prefix. Do
  not claim Alpine's `x-*` or htmx's `hx-*` directive namespaces.
- The package does not depend on Alpine and does not implement Alpine
  directives. Alpine's directives can be useful for small server-rendered HTML
  islands, but Alpine's reactive state and expression runtime are application
  concerns. A host may opt into Alpine in a separately owned island.
  React/Inertia, Alpine, and Feluqa elements must not independently mutate the
  same rendered subtree; React/Inertia remains the Feluqa app reactivity layer.
- Custom elements expose ordinary HTML attributes, DOM properties, and
  standard DOM events. They must tolerate connect/disconnect cycles so htmx
  swaps and other DOM replacement tools do not register duplicate listeners
  or retain removed nodes.
- Register custom elements through an explicit entry point. If a Feluqa tag is
  already defined by an incompatible constructor, report a clear collision
  instead of silently replacing it.
- The primary target is HTML served as `text/html`. XHTML/XML serialization is
  not a compatibility promise until tested in supported browsers; XML
  well-formedness and namespace rules apply there.

### Localization

The package supports static text dictionaries directly on native elements:

```html
<span data-feluqa-i18n-key="greeting">You</span>
```

The document's `lang` attribute selects the translation. Feluqa's helper
updates text safely and falls back to the source text if a translation is
missing. Applications explicitly initialize localization or call the
localization API; importing the package alone does not install global event
handlers.

For repeated text, use stable message keys backed by locale catalogs. For
counts, use message variants selected with `Intl.PluralRules` for the active
locale, including the locale's `zero`, `one`, `two`, `few`, `many`, and `other`
categories where applicable. Interpolate values as text and format numbers,
dates, and currencies with `Intl`. Do not concatenate translated fragments.
The initial implementation does not promise full ICU MessageFormat or
grammatical gender selection.

The runtime must define behavior for locale fallback, catalog loading,
interpolation, missing plural categories, and updates when the document
language changes. It must not silently change `lang` or `dir` on the host page.

### Repeating native templates

Feluqa repeats content by enhancing the browser's native `<template>` element,
not by placing a custom-element wrapper in every parent context. The template
remains an inert, valid placeholder; the runtime clones its content into the
parent so lists receive list items, selects receive options, and tables receive
rows. This supports strict HTML content models without asking the parser to
accept a Feluqa custom-element child where it is not permitted.

The marker value is a stable collection key, not an expression. A matching
inert JSON script provides the initial array. The loop variable is always
`item`; configurable aliases and nested loop scopes are out of the first
version.

```html
<ul>
  <li data-feluqa-fallback-for="statuses">Statuses will appear here.</li>
  <script type="application/json" data-feluqa-items="statuses">
    ["Draft", "Published", "Archived"]
  </script>
  <template data-feluqa-each="statuses">
    <li data-feluqa-text="item"></li>
  </template>
</ul>

<select aria-label="Status">
  <option data-feluqa-fallback-for="statuses" value="">Choose a status</option>
  <script type="application/json" data-feluqa-items="statuses">
    [{"value":"draft","label":"Draft"},{"value":"published","label":"Published"}]
  </script>
  <template data-feluqa-each="statuses">
    <option data-feluqa-attr-value="item.value" data-feluqa-text="item.label"></option>
  </template>
</select>

<table>
  <tbody>
    <tr data-feluqa-fallback-for="people"><td>People will appear here.</td></tr>
    <script type="application/json" data-feluqa-items="people">
      [{"name":"Ada"},{"name":"Grace"}]
    </script>
    <template data-feluqa-each="people">
      <tr><td data-feluqa-text="item.name"></td></tr>
    </template>
  </tbody>
</table>
```

`data-feluqa-items` identifies one JSON array; each template with the same key
repeats that array within its own parent. Keys must be unique within the
managed root. The `data-feluqa-fallback-for` node is valid content for its
parent and remains visible until a valid first render. On success, the runtime
replaces the fallback with clones; an empty array removes the fallback and
renders no items. On invalid data, it leaves the fallback visible and emits
`feluqa:repeat-error` with a stable reason code.

#### Binding and safety

- `data-feluqa-text="item.name"` resolves own data properties and writes a
  scalar as text. Null or missing values become empty text; objects and arrays
  are not stringified implicitly.
- `data-feluqa-attr-*="item.path"` is limited to documented non-event
  attributes, using the matrix below. URL values are validated;
  event-handler attributes, `style`, untrusted markup, and `innerHTML` are
  never binding targets.
- Every top-level element cloned from a template receives
  `data-feluqa-index="0"` (zero-based), and `data-feluqa-first="true"` or
  `data-feluqa-last="true"` where applicable. These reserved attributes are
  available to CSS and scripts; the runtime does not invent classes.
- The path grammar permits identifiers rooted at `item` only. It excludes
  operators, calls, bracket access, optional chaining, and interpolation in
  arbitrary text.
- Nested loops, parent-scope lookup, filters, sorting, and two-way binding are
  out of scope initially.

#### Attribute binding allow-list

The suffix in `data-feluqa-attr-<name>` is checked against this allow-list;
unknown attributes fail build validation and are ignored at runtime with a
stable error event. Element-specific attributes are accepted only on their
matching HTML elements.

| Attribute group | Allowed names | Rules |
| --- | --- | --- |
| Text and semantics | `title`, `lang`, `dir`, `role`, `class`, `hidden` | `class` is a space-separated token list; `hidden` uses boolean semantics. |
| Accessibility | `aria-*` | Names must be valid ARIA attributes; values are written as strings. |
| Form controls | `value`, `name`, `type`, `placeholder`, `required`, `disabled`, `checked`, `selected`, `multiple`, `min`, `max`, `step`, `autocomplete` | Only on compatible native form elements; boolean attributes use boolean semantics. |
| Links | `href`, `target`, `rel` | `href` permits safe relative URLs and `https:`, `mailto:`, or `tel:` URLs; `_blank` targets require `rel="noopener noreferrer"`. |
| Images | `src`, `alt`, `width`, `height`, `loading` | `src` permits safe relative or `https:` URLs; `loading` is `eager` or `lazy`. |

All `on*` event attributes, `style`, `srcdoc`, `action`, `formaction`,
`srcset`, `id`, `data-feluqa-*`, and attributes outside the matrix are
forbidden binding targets. Contracts may narrow this matrix for an element but
must not broaden it without security review and conformance fixtures.

#### Lifecycle

The runtime parses each inert JSON script and performs an initial render when
explicitly started on a root. Applications with changing data call
`FeluqaHTML.setItems(root, key, items)` with a new array; the runtime replaces
only the generated nodes associated with that key. In-place mutation does not
trigger updates. The runtime installs no document-wide observer and does not
poll. Updates use full replacement of generated nodes; keyed diffing and node
reuse are out of scope. Descendant custom elements may disconnect and
reconnect, so they must tolerate that lifecycle. Focus, selection, and
transient DOM state inside replaced nodes are not preserved; applications that
need to preserve such state should avoid replacing the list during that
interaction. Only nodes owned by the matching repeat key are replaced.

The template must produce children valid for its parent. This is what allows
the same feature to work in `<ul>`, `<ol>`, `<select>`, `<tbody>`, and other
contexts that accept script-supporting `<template>` placeholders. Applications
remain responsible for correct native semantics and accessible names. The
runtime never uses a wrapper custom element in these constrained contexts.

### Component contracts

Each dual-rendered element has a small canonical JSON contract and human
documentation. The initial contract covers only stable ID and version, purpose,
public attributes/properties and defaults, events when present, and essential
accessibility behavior. Content models, advanced validation, token mappings,
and renderer-specific details are added only when a concrete shared component
needs them. Single-renderer elements do not require a speculative React
contract.

The browser element and React adapter may have different implementation APIs,
but must agree on the contract's observable meaning. React components belong to
`@feluqa/frontend`; this package must not depend on React, Inertia, or UI-SDK.

### SVG icons and themes

`<feluqa-icon>` is part of this package. `@feluqa/html-elements` ships a small,
curated default sprite for common Feluqa interface needs, so an application
does not need to install the full icon catalog for everyday controls. The
default set covers navigation, common actions, status, and account concepts;
its final contents are chosen from Feluqa's actual UI needs and kept in one
consistent visual style.

The initial curation should favor frequently used, domain-neutral controls:
home, menu, close, search, chevron and directional arrows, plus, check,
warning, info, user, calendar, filter, refresh, save, trash, download, upload,
lock, bell, clock, folder, and heart. This is a starting shortlist, not a
requirement to include every named icon. Keep the shipped set small, review it
against real Feluqa screens, and omit icons that are redundant or rarely used.
Brand marks and product-specific artwork belong in the optional catalog, not
the default UI sprite.

The icon catalog is the canonical source for those vectors. The
`html-elements` release build selects the default set and includes its compact
sprite as a package asset. It is available by default and is loaded as an asset
on demand; it is not inlined as thousands of SVG strings in the JavaScript
runtime. Applications use bare names for the preferred icon set, so common
markup stays independent of the chosen artwork:

```html
<feluqa-icon name="home" aria-label="Home"></feluqa-icon>
<feluqa-icon name="check" decorative></feluqa-icon>
<feluqa-icon name="scan-search" aria-label="Inspect"></feluqa-icon>
```

Icon identifiers use one syntax everywhere: `set/name`, for example
`lucide/search` or `heroicons/academic-cap`. This syntax applies to DOM names,
package metadata, manifests, and Vite configuration. Bare names remain
available in DOM markup and resolve using the configured set order.

Icons are vector SVG, so they remain crisp at different display sizes. The
element renders native `<svg>` and `<use>` markup referencing the generated,
same-origin sprite. The runtime resolves bare names against icon sets in a
deterministic order. Vite may configure a preferred set and the included set
order; without that configuration, the Feluqa set is first, followed by the
other registered sets in manifest order. Resolution uses the first set that
contains the requested name. An explicit namespace selects that set directly.
If no included set contains the name, render the built-in
`circle-question-mark` fallback. The Vite integration supplies the sprite URL
and manifest for selected catalog names. Decorative icons are hidden from
assistive technology; named icons expose an accessible image name. The
contract defines size, `currentColor` behavior, missing-icon behavior, and
direction-sensitive icon metadata. Arbitrary caller-provided SVG is never
treated as trusted input.

Every generated `<symbol>` ID must be collision-resistant and independent of
the document route. Prefix IDs with a Feluqa-owned namespace and derive a
stable hash from the sprite/build namespace plus the fully qualified icon ID;
never use a raw icon name as the complete ID. Default and application-selected
sprites must remain safe when both are present. Resolve the configured sprite
URL against `document.baseURI` once and pass an absolute URL to `<use>`; do not
build relative fragment URLs from the current route. Browser conformance tests
must cover duplicate icon names across sets, simultaneous default and app
sprites, a `<base href>` element, and a nested URL path.

The build tool includes only requested catalog icons by default. Names used by
dynamic server data must be listed in the app's icon allow-list. The full
catalog is an explicit opt-in because including all 7,688 source files in every
app would increase installed and deployed assets unnecessarily. Provide light
and dark semantic tokens, forced-colors behavior, RTL support, and host override
points through CSS custom properties.

The source catalog includes Lucide, Heroicons, Simple Icons, and a small custom
set. Preserve each source's required license notices and any per-icon
attribution or trademark guidance. Package-level Feluqa licensing does not
relicense third-party artwork.

### Security

Treat attributes, translation catalogs, Markdown, and SVG as input boundaries.
Validate component values against contracts, use safe text APIs, and constrain
URL-bearing values. No package entry point loads executable code from a CDN by
default. Optional Markdown and diagram features must sanitize output and remain
separate from the core import path.

## @feluqa/html-blocks

`@feluqa/html-blocks` provides reusable HTML compositions for Feluqa
applications and the future website builder. A block combines existing
`@feluqa/html-elements` into a page section or layout; it is not another
primitive element library.

### Responsibilities

- Publish curated, composable sections and page templates.
- Define each block's editable data, slots, allowed child elements, responsive
  behavior, and preview information.
- Keep user content separate from executable code. Builder output is a
  declarative, versioned tree of trusted blocks and elements.
- Reuse element contracts, icon names, localization, and semantic design
  tokens from `@feluqa/html-elements`.
- Keep block styling scoped and composable, with documented theme behavior.

### Boundaries

`html-blocks` depends on `html-elements`; `html-elements` never depends on
`html-blocks`. Blocks must not redefine button, field, icon, or other primitive
contracts. They must not introduce a second localization or token system.

The package does not own a website renderer, visual editor, application router,
or user-authored JavaScript. Those are separate product capabilities and may
consume the declarative block metadata later.

### Block definition

Every block has a stable ID and version, purpose, localized display metadata,
editable properties with types/defaults/constraints, named slots and allowed
children, responsive constraints, token usage, and a safe rendering or preview
strategy. Breaking changes to saved block data require an explicit migration
plan before the website builder persists such data.

### Security and accessibility

Blocks inherit and preserve the accessibility and security guarantees of the
elements they compose. They must not inject arbitrary HTML, scripts, event
handlers, unsafe URLs, or unchecked SVG. Preview and published output must
preserve semantic headings, keyboard access, language and direction metadata,
focus behavior, and responsive reflow.

## @feluqa/html-assets

`@feluqa/html-assets` is Feluqa's source catalog and build-time asset tool for
icons, illustrations, and fonts. Its current icon catalog contains 7,688 SVG
files across Lucide, Heroicons, Simple Icons, and custom artwork. Illustration
and font catalogs can grow independently. Counts and exact contents may change;
they are not a promise that every application ships every asset.

Keep asset kinds in separate source directories:

```text
icons/          source icon vectors, grouped by collection
illustrations/  named SVG or raster illustration assets
fonts/          web font files and family/style metadata
```

The manifest gives each asset a kind, stable logical name, source format, and
provenance record. Retain the original source asset; optimized output is a
generated build artifact.

### Package responsibilities

- Keep separate icon, illustration, and font catalogs with stable logical
  names and per-asset provenance.
- Validate and optimize SVG, raster, and font files without changing their
  license terms or required notices.
- Provide a machine-readable asset manifest and build tooling for selecting
  requested assets. Combine selected icons into an optimized SVG sprite;
  preserve illustrations and fonts as separately loadable files.
- Include only selected assets in normal application builds. Full-catalog
  output is an explicit opt-in.
- Keep runtime component behavior in `@feluqa/html-elements`; this package
  does not register custom elements or import React, Inertia, or the Go
  framework.

### Runtime and development dependency

The `@feluqa/html-elements` package build uses the icon source catalog to create
its default sprite, including the `circle-question-mark` fallback.
Applications that use only the built-in Feluqa icons need no direct dependency
on `@feluqa/html-assets`; the default sprite ships with
`@feluqa/html-elements`. Applications that use additional catalog assets use
`@feluqa/html-assets` as an optional development/build dependency. Their build
tool reads only requested assets and emits an icon sprite, separately loadable
illustration and font files, and a manifest into the application's public
assets. Production serves those generated files. It does not need the full npm
catalog or a catalog JavaScript bundle at runtime.

`@feluqa/html-elements` owns the `<feluqa-icon>` custom element. It uses native
SVG `<svg>` and `<use>` references to display a name from the generated sprite.
Illustrations and fonts remain separate files; if the HTML package provides a
`<feluqa-illustration>` element, it resolves a logical name to a selected asset
while preserving native image accessibility semantics:

```html
<feluqa-icon name="home" aria-label="Home"></feluqa-icon>
<feluqa-icon name="lucide/scan-search" aria-label="Inspect"></feluqa-icon>
<feluqa-illustration name="empty-state/no-results" alt="No results found"></feluqa-illustration>
```

The illustration element is optional and must not replace native `<img>` when
it adds no useful behavior. Illustrations may use SVG or raster formats such as
WebP, AVIF, or PNG; keep them out of icon sprites and load only selected assets.
Fonts are consumed through generated CSS or explicit asset URLs and are never
loaded automatically merely because their files are present in the package.
Prefer web-ready formats such as WOFF2, with fallback formats only when needed.

The application build supplies generated asset locations and validates
allow-listed names. If names can come from server data, the app declares an
allow-list so the build includes those assets. A name absent at runtime uses
the documented icon fallback. A project that intentionally supports arbitrary
catalog icons may include the full sprite and accept its size cost.

The component contract defines decorative and named accessibility modes,
intrinsic sizing, `currentColor`, RTL behavior, invalid-name fallback, and
loading behavior. SVG remains vector artwork and scales without raster
resolution limits. The package must not inject untrusted SVG strings or load
icons from a remote CDN by default.

### Icon names and manifest

Icon names are stable identifiers. A bare name such as `home` resolves against
the ordered sets in the application build: Vite's configured preferred set is
first when provided; otherwise the Feluqa set is first, followed by other
included sets in deterministic manifest order. The first set containing that
name wins. A source-qualified name such as `lucide/home` explicitly selects a
set and bypasses this search order. If resolution fails, the runtime displays
the built-in `circle-question-mark` icon. The manifest maps each qualified
identifier to its source file, viewBox, source collection, license/provenance
record, and directionality metadata. Renaming or removing a public identifier
is a compatibility change for applications and saved website-builder content.

The manifest also records aliases only when they are intentional and
documented. It must not expose raw filesystem paths as the public API. The
generator rejects duplicate names, malformed SVG, external references,
scripts, event-handler attributes, and unsafe URL schemes. An unresolved icon
name does not break rendering: `<feluqa-icon>` displays `circle-question-mark`.

### Source provenance and licensing

The catalog currently contains assets from Lucide, Heroicons, Simple Icons,
and custom artwork. Source collection licenses do not automatically describe
every icon in a collection. In particular, Simple Icons asks consumers to
check individual icon license/source data; the collection's CC0 license does
not by itself establish that every brand mark is CC0. Preserve available
per-icon license metadata, attribution, and trademark guidance.

Every file must have a provenance record before publication. Custom artwork
must identify its rights holder and grant. Assets with unknown source or
redistribution terms are excluded from generated packages until reviewed.
Feluqa-authored tooling and metadata use EPL-2.0; that does not relicense the
artwork or fonts. The package license notice points to `LICENSES.md`, which
must carry the complete source and notice inventory for the files actually
shipped.

### Build and security requirements

- Support explicit selection for each asset kind and deterministic output.
- Generate the same sprite and manifest from the same inputs and tool version.
- Preserve required SVG geometry and accessibility metadata while removing
  unsafe or irrelevant markup.
- Never accept raw SVG from application data as a trusted icon.
- Keep generated sprite IDs deterministic and collision-free.
- Prefix/hash symbol IDs from the sprite/build namespace and fully qualified
  icon ID. Verify `<use>` URL resolution with `<base>` and nested routes.
- Emit license/provenance notices for the selected assets alongside generated
  output.
- Verify every selected asset against the provenance manifest and
  `LICENSES.md`; fail when a selected file is absent, has no verified license,
  or needs a notice that is missing from generated output.
- Generate notices for the selected assets, not a misleading blanket license
  for the entire source catalog.
- Report unresolved icon names and use the documented runtime fallback;
  reject malformed assets, missing provenance, or unresolved license records.
