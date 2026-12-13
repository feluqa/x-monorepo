# Feluqa npm packages

**Status:** Proposed package boundaries

This document defines the npm package boundaries for Feluqa's browser
components. It keeps related browser capabilities together and creates an npm
package only when it has a distinct public API, release lifecycle, or consumer.

## Packages

| Package | Owns | Depends on |
| --- | --- | --- |
| `@feluqa/frontend` | React and Inertia application frontend; React adapters for shared Feluqa elements | React, Inertia, UI-SDK, `@feluqa/html-elements` |
| `@feluqa/html-assets` | Source catalogs for icons, illustrations, and fonts; provenance and build-time asset selection | Build-time tools and asset metadata |
| `@feluqa/html-elements` | Browser runtime, native HTML enhancements, localization, icon and illustration elements, tokens, and reusable elements | Browser platform APIs at runtime; selected assets from `@feluqa/html-assets` when built |
| `@feluqa/html-blocks` | Reusable page and section compositions for applications and the future website builder | `@feluqa/html-elements` |

There is no separate `html-core` or `html-extension` npm package. Runtime
helpers and localization live inside `html-elements` in internal areas such as
`src/core/` and `src/i18n/`. Icons, illustrations, and fonts share a distinct
asset package because each needs source provenance and build-time selection;
browser elements that display them remain in `html-elements`.

`@feluqa/frontend` remains the React and Inertia application frontend. For
components that must be identical in React and plain HTML, React renders the
canonical custom element supplied by `@feluqa/html-elements`; it does not
reimplement that element as a second React control. React and Inertia still own
application pages, navigation, and application state.

### Responsibilities in React applications

- **React and Inertia** compose application pages, handle navigation, and
  update application state.
- **`@feluqa/html-elements`** owns shared browser controls such as buttons.
  These same custom elements are used in React applications and plain HTML.
- **UI-SDK** remains useful for React-specific composition and primitives that
  have no shared HTML element. It can provide the JSX adapter layer for shared
  elements, but must not implement a competing button or control with separate
  behavior and styling.
- **`@feluqa/frontend`** connects these pieces: its React adapters map JSX
  properties and events to the canonical custom elements, while its Vite
  integration registers and bundles the required elements.

This keeps React valuable for interactive application structure without making
React a prerequisite for Feluqa's shared controls.

## Dependency direction

```text
@feluqa/frontend ---> @feluqa/html-elements

@feluqa/html-blocks ---> @feluqa/html-elements
                               |
                               | build-time asset selection
                               v
                        @feluqa/html-assets
```

`@feluqa/frontend` depends on `@feluqa/html-elements` because its shared React
controls use those same browser components. The dependency is one-way:
`html-elements` never imports React, Inertia, UI-SDK, or the Go framework.
React applications get the canonical elements through the frontend integration;
plain HTML applications can use them directly. HTML blocks also depend on
elements because their markup composes those elements. npm's standard
`dependencies` field records these installable package edges.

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

The frontend consumes the element package and its generated component
contracts. The HTML packages do not import React, Inertia, UI-SDK, or the Go
framework. The Go framework may refer to stable component contract IDs, but it
does not depend on npm source.

## Application integration and Vite build

Vite is the recommended web asset build for Feluqa starters, including plain
HTML applications. It is a development/build tool, not a runtime requirement.
The browser output is ordinary HTML, CSS, JavaScript, fonts, and images. Vite
and the HTML asset pipeline do not require Go, React, Inertia, PHP, or a Feluqa
backend.

Keep one browser asset pipeline with two thin application integrations:

- `@feluqa/frontend/vite` is the single Vite plugin for React/Inertia apps. Its
  discovers pages and frontend extensions, checks the Inertia contract, and
  registers the shared HTML elements and selects their assets under the hood.
  The app does not add a second Feluqa plugin.
- `@feluqa/html-elements/vite` is the single Feluqa plugin for plain
  HTML/CSS/JavaScript and server-rendered sites such as PHP apps. It handles
  element registration, optional routing/Markdown features, and the same asset
  pipeline without installing or importing `@feluqa/frontend`.

If a site uses no Feluqa elements, router, Markdown, or catalog assets, it can
use Vite directly with no Feluqa plugin. Vite still builds its HTML entry and
linked CSS/JavaScript. All three cases use one Vite build and one output
directory; an app never needs separate builds for Feluqa and its own assets.
These Feluqa Vite entry points are required APIs in this specification. Until
an entry point and its options are implemented and released, a starter must
not present it as a working configuration.

Implementation status in this monorepo: `@feluqa/frontend/vite` exists. The
`@feluqa/html-elements` source now has an initial browser runtime and a basic
`/vite` registration plugin, but asset scanning/selection, default sprite
generation, component contracts, and the complete specified runtime remain
planned. The HTML-elements package remains private until its release gate
passes. `@feluqa/frontend`
declares `@feluqa/html-elements` as a runtime dependency; publish a compatible
HTML-elements release before publishing a frontend release that requires it.
The plain Vite configuration is usable today for ordinary HTML/CSS/JavaScript.
Keep these status labels accurate as code lands.

### Inertia and React application

`feluqa new --web` uses the framework integration. The frontend wire-contract
version is independent of npm and framework package versions, but the normal
application config must not make developers copy that version manually. The
plugin reads and validates the contract metadata shipped with its compatible
Feluqa frontend release. A deliberate override is an advanced diagnostic, not
a required starter setting.

```ts
import { defineConfig } from 'vite'
import feluqa from '@feluqa/frontend/vite'

export default defineConfig({
  plugins: [feluqa()],
  server: { host: 'localhost', port: 5173, strictPort: true },
})
```

The current plugin defaults to `resources/js/pages` and `public/build`. It
discovers app and declared package pages, builds the shared React/Inertia entry
and styles, and validates its packaged Inertia source contract. The Vite plugin
also accepts explicit view directories to scan for Feluqa icon references in
server-rendered templates, including `.html` and `.blade.php` files. Configure
these directories once; the scanner includes referenced SVGs automatically.
The target plugin registers the shared HTML elements and composes asset selection through
the same resolver as the plain HTML integration. Built-in Feluqa icons should work
without installing the full `@feluqa/html-assets` catalog. Extra catalog
assets are discovered by scanning configured view directories for static
references; applications with server-selected names provide an allow-list
through an optional plugin setting. React 19 or newer is required by `@feluqa/frontend`. The application does not
repeat the Inertia contract version or
output directory in its normal configuration. Advanced overrides remain
optional and must be documented by the released plugin.

Run `npm run dev` for local HMR. For production, `npm run build` writes the
frontend to `public/build`; the Feluqa Go panel reads
`public/build/.vite/manifest.json` and serves those assets without a Go embed
step. Deploy the contents of `public/build` with the application. Other backend
implementations consume the same Vite manifest contract.

### Plain HTML, CSS, and JavaScript

A one-page landing site needs no Feluqa runtime or custom Vite plugin. Vite
uses `index.html` as the build entry and follows its module and stylesheet
references. The default `vite build` writes the finished site to `dist/`:

```ts
import { defineConfig } from 'vite'

export default defineConfig({
  build: { outDir: 'dist' },
})
```

The app's `package.json` can expose the direct commands `vite` and
`vite build`. A static one-page site needs no manifest because its HTML is the
entry point and Vite rewrites its asset references during the build. Its source
can stay small and familiar:

```text
index.html
src/main.js
src/style.css
vite.config.ts
```

When the site wants Feluqa elements, the optional router, Markdown, or selected
catalog assets, it adds the HTML integration as its only Feluqa Vite plugin:

```ts
import { defineConfig } from 'vite'
import feluqaHTML from '@feluqa/html-elements/vite'

export default defineConfig({
  plugins: [feluqaHTML()],
})
```

`@feluqa/html-elements/vite` is independent of `@feluqa/frontend`. This is the
target API shape; its export and options must exist before a starter depends on
them. The default build uses `index.html` and writes `dist/` with a standard
Vite manifest. Importing the plugin includes the small core registration
runtime, so HTML authored in `.html`, PHP, or another server template can use
core Feluqa elements without a separate bootstrap import. Applications that do
not use Vite register elements with the documented browser entrypoint
themselves. The plugin discovers static asset references in Vite inputs and explicitly
configured server view directories (for example `.html` and `.blade.php`).
The scanner adds referenced icon SVGs to the build automatically. Names
rendered only from backend data still require a build-time allow-list. In Vite
development, requesting an icon absent from scanned references and the
allow-list emits an explicit console warning before the production fallback is
used. Optional
router, Markdown, Mermaid, and extra catalogs are included only when their
documented elements or imports are used; the plugin then emits only the
referenced code and assets. Extra catalog sets require `@feluqa/html-assets`
as a development dependency. The runtime dependency remains
`@feluqa/html-elements`. A basic site that uses no Feluqa feature should omit
this plugin and use plain Vite.

The HTML app starter declares the runtime package in the normal npm dependency
graph and uses its Vite export in `vite.config.ts`:

```json
{
  "dependencies": {
    "@feluqa/html-elements": "^0.1.0"
  },
  "devDependencies": {
    "vite": "^8.1.6"
  }
}
```

The plugin imports element registration and styles into the single Vite build;
the app uses elements such as `<feluqa-icon>` directly in its HTML. Vite
selects only referenced built-in assets. `@feluqa/html-blocks` is an additional
npm dependency only in apps that import a published block; it is not a
mandatory part of the base HTML runtime. The generated starter includes a
lockfile and installs with `npm ci`.

The `npm/html-elements` package has a private initial runtime implementation;
`npm/html-blocks` has package metadata and an empty manifest. Neither is yet a
publishable npm release. The HTML starter release gate therefore requires the HTML-elements npm release,
its `/vite` export, and a lockfile resolved from that release. Do not publish
the starter asset or advertise `feluqa new --html` as usable until that gate
passes.

### PHP and other server-rendered applications

PHP, Ruby, Python, and other backends use the same plain HTML integration. The
backend owns its routes and renders HTML; Vite builds the linked entry and
assets without requiring a frontend framework. If no Feluqa browser feature is
used, omit the plugin entirely and use Vite's standard configuration. For a
PHP application that uses Feluqa elements, the configuration is:

```ts
import { defineConfig } from 'vite'
import feluqaHTML from '@feluqa/html-elements/vite'

export default defineConfig({
  plugins: [feluqaHTML()],
  build: {
    outDir: 'public/build',
    manifest: true,
    rollupOptions: { input: 'resources/js/app.js' },
  },
})
```

If the PHP app uses no Feluqa browser features, remove the plugin and keep the
same `build` block. Vite never requires a PHP or Go integration.

The backend reads Vite's standard `.vite/manifest.json` to emit the built CSS and
JavaScript entry in its HTML layout. Feluqa does not require a PHP package or
server-specific runtime. A PHP helper may wrap manifest lookup, but it is an
adapter over the same Vite manifest, not another build system. The same
manifest contract applies to any backend language. The backend emits the
resulting tags in its shared layout; routes, templates, and deployment remain
owned by that backend.

Application scripts stay ordinary Vite commands:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build"
  }
}
```

In development, the backend layout points to the Vite dev server for the
entrypoint and HMR client. For deployment, run `npm run build`, publish the
configured output directory alongside the backend application, and use the
manifest to emit hashed asset URLs. A static HTML site deploys the contents of
`dist/` directly. Feluqa requires no extra build pipeline or post-build copy
step.

### Starter layout and supported shapes

Keep starter kits as top-level templates, separate from framework
implementation source. Name a kit after the result it scaffolds, not after
Feluqa as a framework brand:

```text
starter-kits/
  web-app/          # Feluqa web application; ERP modules are optional
  erp-module/       # a module installed into a Feluqa ERP application
  product/          # an independently versioned Feluqa product application
  html-app/         # HTML/CSS/JavaScript app using @feluqa/html-elements
  cli-app/          # console-only Go application
```

`web-app` creates a Go web application with the Feluqa framework and
`@feluqa/frontend`; the generated app may enable ERP modules or remain a site
and back office without ERP. `erp-module` creates an installable ERP capability
such as CRM or a scraping module, not a standalone host application.
`product` creates an independently versioned Feluqa product, with its own
repository identity and release lifecycle. `html-app` creates a small Vite web
app using `@feluqa/html-elements` from npm, without Go, React, or Inertia. It
uses the package's Vite entry and may add `@feluqa/html-blocks` when it consumes
a published block. `cli-app` creates a console-only Go app and has no web
handlers, pages, or frontend dependencies.

These are purpose-based kit names. Create a directory only when its scaffold,
manifest, documentation, CLI selection, and release verification are ready;
the table is not a claim that every kit has shipped. Each kit has its own
manifest, dependencies, commands, and README. Its generated project works
without a monorepo checkout. The starter release artifact preserves the kit
roots, and `feluqa new` extracts only the selected kit. A kit choice is offered
only when that kit is included in the artifact and verified by the release
check. In particular, `html-app` cannot be released until
`@feluqa/html-elements` is published to npm and its lockfile is generated from
that release.

### Browser router and optional document features

`@feluqa/html-elements` may provide an opt-in `<feluqa-router>` for small
HTML sites that want one shared shell and route fragments. The router owns
navigation and the content outlet; headers and footers remain mounted while a
route changes. It discovers route files under the site's pages directory:
relative paths become route paths, and `index.html` or `index.md` resolves to
its containing directory. Ordered numeric filename prefixes affect menu order
but are removed from public URLs. The router generates its route manifest from
the filesystem rather than requiring a hand-maintained route table. It
supports history mode when the host serves a fallback to the shell and hash
mode for static hosts such as GitHub Pages. A one-page landing site does not
register or download the router.

The same package may expose optional Markdown and diagram elements. Vendored
browser ESM libraries live in `npm/html-elements/ecmas/` with their upstream
licenses and notices: Marked parses Markdown, and DOMPurify sanitizes the
resulting HTML immediately before insertion. Mermaid is vendored there as one
versioned, self-contained `mermaid.esm.min.mjs` browser module, bundled from
the official distribution. These local sources must not be fetched from a CDN
or a monorepo-only path. Vite includes Mermaid in an optional lazy-loaded
feature chunk that is absent from the normal HTML-elements entry. This lets a
static docs site use Markdown and Mermaid without React, while a small landing
page pays none of that bundle cost. Pin vendored versions and run license,
provenance, and no-external-import checks at package build and release time.

### Output and deployment contract

Every Vite mode emits one build to its configured `outDir`. Plain Vite sites
get Vite's normal output; they emit `.vite/manifest.json` only when requested
by the app. Feluqa integrations enable a manifest for backend asset lookup.
Feluqa maps and selected catalog assets are added only when a Feluqa plugin is
enabled:

```text
public/build/ or dist/
  .vite/manifest.json                           # when manifest output is enabled
  assets/app-<content-hash>.js
  assets/app-<content-hash>.css
  assets/feluqa-icons-<content-hash>.svg       # only when icons are used
  assets/illustrations/<name>-<content-hash>.* # only selected illustrations
  assets/fonts/<name>-<content-hash>.*         # only selected fonts
```

The Feluqa plugin emits a `feluqa-assets.json` build map consumed by the
browser runtime and backend adapter. It maps stable logical names to the
hashed files in that build. The server injects a build ID in the root document
and partial-response metadata; fragments carry logical names, never guessed
hashed URLs. A build mismatch causes a full reload or asset-context refresh
before partial markup is installed. Publish hashed files with immutable cache
headers and retain prior files long enough for cached pages and in-flight
requests. Plain Vite projects without the Feluqa plugin use only Vite's
standard manifest.

## Shared component contract

For a component shared by HTML and React, the browser custom element in
`@feluqa/html-elements` is the implementation and source of truth. Its
component definition declares its public attributes/properties and defaults,
events, purpose, and accessibility behavior alongside the implementation. A
generator reads that definition and emits the versioned JSON contract; nobody
edits a second JSON copy by hand. The generated contract is validated against
the contract schema and supplies React adapter types, documentation, and
tooling metadata.

Keep the initial contract small: stable contract name and version, purpose,
public attributes/properties and defaults, events when present, and essential
accessibility behavior. Add fields only when a real shared component needs
them. CI checks that generated artifacts are current and verifies that the
React adapter forwards inputs and events to the same custom element. Shared
fixtures check observable defaults, supported inputs, events, and accessibility
behavior; they do not define a second implementation or encode internal
rendering details. A component implemented only for one environment needs no
speculative cross-environment contract.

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

Feluqa-authored code uses EPL-2.0. Source copied from Lit remains subject to
Lit contributors' MIT license and required copyright/license notices; copying
it does not make that source Feluqa-authored or replace its license with
EPL-2.0. Keep the upstream MIT notice with the copied source and include the
required notice in the package distribution. The package must accurately
document its mixed licensing; do not claim that third-party source is solely
EPL-2.0 or omit its required notices. Record the exact upstream version,
source files, and Feluqa modifications. Review provenance, license, and
notices before importing code or generated assets.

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
applications. It does not require React, Inertia, the published `lit` npm
package, or another runtime package. Its element-authoring foundation is a
maintained, selectively copied Lit implementation inside this package.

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
- Keep Light DOM as the default. Compile component styles with a deterministic
  `data-f-<hash>` scope attribute so component rules cannot affect unrelated
  document nodes. This scope is an implementation detail, not an override API.
  Use `@layer feluqa.components` for default component styles. Expose supported
  visual customization through documented `--feluqa-*` custom properties on
  the custom element host. Use Shadow DOM only when it solves a concrete
  isolation problem and the element documents its parts and CSS hooks.
- Preserve keyboard behavior, focus, accessible names and states, form
  semantics, RTL direction, reduced motion, forced colors, and zoom.

### Creating an element (Lit-derived authoring API)

New Feluqa elements use a local authoring API derived by copying the relevant
Lit source into `@feluqa/html-elements`. This is an explicit source fork, not
just a visual or conceptual inspiration and not a dependency on `lit` from
npm. Keep the copied foundation small and scoped to authoring and rendering
custom elements: the reactive element base, tagged HTML and CSS templates,
reactive properties, and lifecycle/render scheduling needed by those APIs.
Do not copy Lit features that Feluqa does not use. Keep the forked code in a
clearly identified internal directory, with upstream version, source paths,
local changes, and required MIT notices recorded in the package's third-party
notices.

The public Feluqa base class and helpers wrap or re-export that local code so
element authors do not import upstream Lit paths:

```ts
import {
  FeluqaElement,
  customElement,
  property,
  html,
  css,
} from '@feluqa/html-elements/element'

@customElement('feluqa-status-badge')
export class StatusBadge extends FeluqaElement {
  @property({ type: String }) status = 'draft'

  static styles = css`
    :host {
      display: inline-flex;
      color: var(--feluqa-badge-color, blue);
    }

    .badge {
      border-radius: var(--feluqa-badge-radius, var(--feluqa-radius-control));
    }
  `

  render() {
    return html`<span class="badge">${this.status}</span>`
  }
}
```

The element renders into Light DOM. The package build compiles `static styles`
using a CSS parser. It derives a stable short hash from the package-relative
source path and custom element tag, places the resulting `data-f-<hash>` on the
host and every Feluqa-owned rendered node, and rewrites selectors. `:host`
becomes `feluqa-status-badge[data-f-<hash>]`; ordinary selectors such as
`.badge` are scoped to matching owned nodes. The compiler handles selector
lists, nested rules, and supported at-rules; it must not use regular-expression
replacement as a CSS parser. It does not mark or style consumer-owned child
content. The Light DOM renderer applies the scope attribute to every element
node it creates from the component's render template, including nodes created
by later property updates or nested/repeated templates. It applies the marker
as part of rendering, not with a `MutationObserver`. On initial connection or
hydration, it must leave pre-existing child nodes untouched and unmarked;
consumer-provided children never acquire the component's scope marker. Text
nodes need no marker. The generated rules are wrapped in
`@layer feluqa.components` and
registered once per document by the runtime using a `<style data-f-style="<hash>">`
element. The insertion path must support the host application's CSP nonce
configuration. A component's scope attribute and internal selectors are not
public styling hooks.

The component contract declares public CSS custom properties, their value
types, and defaults. This badge exposes `--feluqa-badge-color` and
`--feluqa-badge-radius`. They are read from the host by the compiled styles;
ordinary CSS custom-property inheritance applies to descendants. Names such as
`--_private` do not disable inheritance and must not be treated as isolation.
React adapters generate typed style-property support for the tokens declared
by each component contract, so React applications can override them on the
custom element host or through a host class. Do not expose internal class names
or generated scope attributes as component override APIs. Do not add a generic
class/attribute bag initially; add a narrowly typed component prop only when a
real use case needs structural customization.

Normal component rules stay in `@layer feluqa.components`, allowing ordinary
unlayered application CSS to override them without `!important`. Applications
that put overrides in cascade layers must declare their layer order after
`feluqa.components`. Document tokens as the supported override path; the CSS
layer does not make private internal selectors part of the public contract.

The exact decorator syntax and supported property converters are defined by
the package's TypeScript configuration and documented exports. Every public
element still follows browser custom-element rules, uses a `feluqa-` tag, and
documents its HTML attributes, properties, events, accessibility, and public
CSS custom properties. Document slots when the element uses them and Shadow
DOM parts only when the element uses Shadow DOM. Register elements through
explicit package entry points; importing
the authoring helpers alone does not globally register the element classes.

The copied reactive lifecycle updates an individual custom element when one
of its declared properties changes. It is not an application state store,
page router, or replacement for React/Inertia. Plain HTML and server-rendered
applications can use these elements without React; Feluqa's React adapter may
use the same elements while React/Inertia owns application state and page
navigation. Do not allow both systems to reconcile the same DOM subtree.

The published package contains the copied runtime code, so browser users need
no separate Lit download and the implementation remains available in the
browser. Builds and source maps must not expose unresolved imports from the
upstream `lit` package.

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
reuse are out of scope. `data-feluqa-each` is intended for static or
infrequently updated lists and is discouraged for lists containing interactive
`<input>` fields, because replacement loses focus, selection, and transient
input state. Descendant custom elements may disconnect and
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

The browser element owns behavior and rendering for shared controls. Its
component definition is the source from which the build generates the JSON
contract and human-facing reference data. The initial generated contract covers
the component name and version, purpose, public attributes/properties and
defaults, events when present, and essential accessibility behavior. Add
fields only when a real component needs them. Do not hand-maintain a second JSON
contract or a parallel React implementation.

`@feluqa/frontend` requires React 19 or newer. React 19 natively supports
custom-element properties and events, so no React 18 compatibility adapter is
required. The React adapter belongs to `@feluqa/frontend` and provides ergonomic JSX
props/events while rendering that custom element. Its generated declarations
and adapter metadata come from the contract. The adapter must preserve native
custom-element behavior and events. UI-SDK may provide React-only composition
and adapter utilities, but shared controls must delegate to the custom element
instead of duplicating its behavior. `@feluqa/html-elements` must not depend on
React, Inertia, or UI-SDK.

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

The build tool includes requested catalog icons by default, scanning Vite inputs
and configured server view directories (such as `.html` and `.blade.php`).
Configure those directories in the Feluqa Vite plugin so developers do not have
to maintain a second list of static template references. Names used only by
dynamic server data must be listed in the app's icon allow-list; Vite
development warns in the console when a requested name is missing from both
the scan and allow-list. The full
catalog is an explicit opt-in because including all 7,688 source files in every
app would increase installed and deployed assets unnecessarily. Provide light
and dark semantic tokens, forced-colors behavior, RTL support, and host override
points through CSS custom properties.

The source catalog includes Lucide, Heroicons, Simple Icons, and a small custom
set. Preserve each source's required license notices and any per-icon
attribution or trademark guidance. Package-level Feluqa licensing does not
relicense third-party artwork.

### Security

Treat every value from attributes, properties, server data, translation
catalogs, Markdown, and SVG as untrusted, regardless of whether it came from a
Feluqa API. Apply validation at the point where a value enters a browser
security context; a value safe as text is not automatically safe as a URL,
HTML, CSS, or executable resource.

- **Text:** Localization, component labels, and repeat bindings use text
  nodes/`textContent`; they never interpret translations or data as HTML or
  SQL. Do not build SQL, selectors, templates, or executable code by
  concatenating untrusted values. Applications remain responsible for
  parameterized SQL queries on the server.
- **HTML:** Core runtime features never write untrusted strings to
  `innerHTML`, `outerHTML`, `insertAdjacentHTML`, or `document.write`. If an
  optional Markdown feature intentionally renders HTML, it must sanitize the
  parsed result with DOMPurify immediately before insertion. No general
  `trust`, sanitizer-bypass, or `unsafeHTML` escape hatch is provided.
- **URLs:** Validate values by destination, after parsing and normalization.
  Link `href` accepts safe relative URLs and `https:`, `mailto:`, or `tel:`;
  image `src` accepts safe relative URLs and `https:`. Reject `javascript:`,
  `data:`, `vbscript:`, executable/resource URLs, and malformed values unless
  a specific component contract defines a narrower, reviewed policy. For
  `target="_blank"`, enforce `rel="noopener noreferrer"`.
- **CSS and attributes:** Runtime data binding does not accept arbitrary style
  strings or event-handler attributes. React adapters may forward only the
  component contract's typed `--feluqa-*` custom properties on the host; token
  types must constrain values to the intended CSS value grammar. Only the
  documented attribute binding allow-list is writable; element contracts may
  narrow it but cannot add executable or HTML parsing sinks.
- **Dictionaries:** Inline i18n JSON is capped at 4 KiB UTF-8. Oversized or
  malformed data leaves source text unchanged and emits `feluqa:i18n-error`.
  Build-time checks report the source location where available.
- **Defense in depth:** Avoid direct DOM APIs that parse strings. Keep runtime
  sinks compatible with browser Trusted Types enforcement; recommend that
  applications deploy a suitable Content Security Policy and enable Trusted
  Types where their browser targets permit it. These headers supplement the
  runtime rules and do not replace contextual validation.

No package entry point loads executable code from a CDN by default. Optional
Markdown and diagram features must sanitize output and remain separate from the
core import path. Security-sensitive exceptions require a component-specific
contract, explicit review, and conformance fixtures; there is no blanket trust
mechanism analogous to Angular's `bypassSecurityTrust*` APIs.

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
allow-listed names. The Vite integration scans configured view directories for
static icon references; names that can come from server data still go in the
allow-list so the build includes those assets. In Vite development, a requested
name missing from both sources produces a console warning. A name absent in
production uses the documented icon fallback. A project that intentionally supports arbitrary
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
