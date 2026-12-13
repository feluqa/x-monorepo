# `@feluqa/html-elements` specification

**Status:** Proposed

`@feluqa/html-elements` is Feluqa's browser-native component package. It
provides accessible HTML enhancements and reusable elements for plain HTML
applications. It does not require React, Inertia, Lit, or a separate runtime
package.

The package boundary and shared requirements are defined in
[`npm/SPECIFICATIONS.md`](../SPECIFICATIONS.md).

## Package contents

Keep one npm package with source areas organized by responsibility:

```text
src/
  core/       DOM-safe helpers, registration, lifecycle, shared contracts
  i18n/       locale selection, catalogs, text and plural message updates
  icons/      Feluqa icon names, accessible icon element and icon assets
  elements/   buttons, fields, selects, dialogs, tabs, badges, and others
  tokens/     semantic CSS tokens and theme styles
```

These are directories within one package, not separately versioned npm
packages. `html-core`, `html-extension`, and `html-icons` are not package
boundaries. Keep Markdown rendering and diagram support out of the core browser
entry point; if included, expose them as optional features so ordinary element
users do not load their parsers.

## Browser behavior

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

## Localization

The package supports static text dictionaries directly on native elements:

```html
<span data-i18n='{"fr":"Moi","en":"You","es":"Tú","ar":"أنت"}'>You</span>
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

## Component contracts

Each element has a canonical JSON contract and human documentation. The
contract covers:

- stable ID and contract version;
- purpose and localized user-facing meanings;
- content, slots, attributes, properties, defaults, and validation;
- emitted DOM events and their payloads;
- accessibility role, name, keyboard operation, focus, and state behavior;
- semantic style tokens and native HTML mappings;
- examples and conformance cases.

The browser element and React adapter may have different implementation APIs,
but must agree on the contract's observable meaning. React components belong to
`@feluqa/frontend`; this package must not depend on React, Inertia, or UI-SDK.

## Icons and themes

Icons are part of this package, not a separate npm package. Keep a stable icon
name registry, local assets, accessible decorative/named modes, and explicit
direction-sensitive metadata. Do not accept arbitrary caller-provided SVG as
trusted content. Provide light and dark semantic tokens, forced-colors
behavior, RTL support, and host override points through CSS custom properties.

## Security

Treat attributes, translation catalogs, Markdown, and SVG as input boundaries.
Validate component values against contracts, use safe text APIs, and constrain
URL-bearing values. No package entry point loads executable code from a CDN by
default. Optional Markdown and diagram features must sanitize output and remain
separate from the core import path.
