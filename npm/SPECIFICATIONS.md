# Feluqa npm packages

**Status:** Proposed package boundaries

This document defines the npm package boundaries for Feluqa's browser
components. It keeps related browser capabilities together and creates an npm
package only when it has a distinct public API, release lifecycle, or consumer.

## Packages

| Package | Owns | Depends on |
| --- | --- | --- |
| `@feluqa/html-elements` | Browser runtime, native HTML enhancements, localization, icons, tokens, and reusable elements | Browser platform APIs |
| `@feluqa/html-blocks` | Reusable page and section compositions for applications and the future website builder | `@feluqa/html-elements` |

There is no separate `html-core`, `html-extension`, or `html-icons` npm package.
Their relevant source belongs to `html-elements` in internal areas such as
`src/core/`, `src/i18n/`, and `src/icons/`. These are source directories, not
additional installable packages. If a capability later needs an independent
release and has real consumers outside `html-elements`, its boundary can be
reconsidered with evidence.

`@feluqa/frontend` remains the React and Inertia application frontend. It may
share component meanings, localization catalogs, icon names, and design tokens
with the HTML packages, but it owns React rendering and application state.
Importing an HTML contract must not register custom elements as a side effect.

## Dependency direction

```text
@feluqa/html-blocks ---> @feluqa/html-elements
                                  ^
                                  |
                       @feluqa/frontend
```

The frontend consumes shared definitions through explicit exports or generated
artifacts. The HTML packages do not import React, Inertia, UI-SDK, or the Go
framework. The Go framework may refer to stable component contract IDs, but it
does not depend on npm source.

## Shared component contract

Each reusable element has one canonical, machine-readable contract. It defines
its purpose, content and slots, attributes and properties, defaults, events,
accessibility behavior, semantic tokens, and examples. HTML and React adapters
may implement the same contract with platform-appropriate APIs. The contract
describes observable behavior; it does not prescribe a renderer or class
hierarchy.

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

Inline dictionaries are supported for small, self-contained strings:

```html
<span data-i18n='{"fr":"Moi","en":"You","es":"Tú","ar":"أنت"}'>You</span>
```

The helper selects the best exact or base-language match, then falls back to
the source text already in the element. It writes plain text, never parses
translations as HTML. `lang` and `dir` remain standard HTML attributes; the
helper does not infer layout direction from translated text.

Repeated or longer translations belong in locale catalogs referenced by a
stable message key, rather than repeated inline JSON. The runtime should expose
a small API to register or load catalogs and update the active locale. Catalog
loading is explicit and may be lazy; no network request or global observer is
started merely by importing the package.

Plural messages use locale-aware categories selected through
`Intl.PluralRules`, not English singular/plural assumptions. The message data
can provide category variants per locale, for example:

```html
<span
  data-i18n-count="3"
  data-i18n='{"en":{"one":"{count} item","other":"{count} items"},"fr":{"one":"{count} élément","other":"{count} éléments"},"ar":{"zero":"No items","one":"{count} item","two":"{count} items","few":"{count} items","many":"{count} items","other":"{count} items"}}'
>3 items</span>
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
