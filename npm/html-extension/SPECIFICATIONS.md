# Feluqa HTML Extension Specification

**Status:** Proposed  
**Owner:** Feluqa  
**Source location:** `npm/html-extension/`  
**Primary purpose:** define the browser runtime and shared contracts that power Feluqa HTML elements and can be consumed by Feluqa React components.

## 1. Purpose

Feluqa HTML Extension is Feluqa's dependable UI foundation for the web. It provides reusable, accessible browser components, their contracts and design tokens, a small custom-element runtime, and optional browser capabilities for safe Markdown and diagrams.

It follows the component-contract approach demonstrated by Dependable UI. Each component has a documented purpose, content model, props, events, accessibility behavior, style tokens, and browser-specific extensions. Implementations can use different rendering technologies while conforming to the same public contract.

Feluqa owns and maintains this project. It must not require applications to install Lit. Feluqa HTML elements add browser capabilities to native HTML elements and remain browser components. React/Inertia in `@feluqa/frontend` owns reactive application rendering and page state.

## 2. Product structure

The monorepo keeps related npm projects together while preserving independently versioned package boundaries:

```text
npm/
├── html-blocks/       # Composable page and section templates for the website builder
├── html-elements/     # Feluqa's reusable browser components and their contracts
├── html-extension/    # Browser runtime, shared contracts/tokens, icons, Markdown and diagrams
└── other-npm-packages/
```

Each directory is an npm package with its own `package.json`, exports, release version, tests, and Feluqa manifest metadata. The monorepo path is the source location; `feluqa.repo` declares the package's split release destination.

### 2.1 `@feluqa/html-extension`

This package owns the web-component runtime and browser foundation:

- a Feluqa-owned browser augmentation runtime and custom-element registration;
- observed attributes, native-element composition, event handling, and component styles;
- shared design tokens, themes, icon-name registry, and contract utilities;
- optional Markdown parsing and sanitization entry points;
- optional Mermaid rendering and Feluqa diagram customization;
- component discovery and runtime helpers used by `@feluqa/html-elements`.

It is a browser runtime package. It does not import React, Inertia, UI-SDK, or Feluqa's Go framework.

### 2.2 `@feluqa/html-elements`

This package owns Feluqa's concrete reusable browser elements: for example buttons, fields, selects, dialogs, tabs, badges, and icons. Each element owns its component contract, implementation, styles, documentation, and conformance cases. Elements build on `@feluqa/html-extension` and are usable in ordinary HTML without React.

Elements use a Feluqa-prefixed custom-element namespace, such as `<feluqa-button>` and `<feluqa-icon>`. Names must be valid custom-element names and must not retain Dependable UI's `srs-*` names in Feluqa's public API.

### 2.3 `@feluqa/html-blocks`

This package owns higher-level, composable templates for the future website builder. A block combines elements into a meaningful layout or page section, declares its editable data and slots, and records any constraints needed by the builder. Blocks depend on the element contracts they compose; elements never depend on blocks.

Blocks are not a second component catalogue. They describe useful compositions of elements and content, not another implementation of buttons, fields, or other primitives.

### 2.4 Existing `@feluqa/frontend`

`src/framework/frontend/` remains the React, Inertia, UI-SDK, and Vite package for Feluqa applications. Its React components may implement the same public element contracts using UI-SDK primitives. They must share contract meanings, prop names where applicable, semantic tokens, icon names, and conformance expectations with `@feluqa/html-elements`.

The React implementation and the custom-element implementation are separate adapters. A React application uses the React adapter for a component; a framework-independent HTML page uses the custom element. They must not both install behavior on the same rendered control.

UI-SDK remains a React interaction dependency, not a dependency of `@feluqa/html-extension`. Keep its version and compatibility requirements in the React frontend package. Avoid adding UI-SDK to Go modules or the Go host dependency graph.

## 3. Dependency direction

The dependency direction is:

```text
@feluqa/html-blocks ---> @feluqa/html-elements ---> @feluqa/html-extension
                                  ^                         ^
                                  |                         |
                       @feluqa/frontend (React adapter) ---+
```

The React frontend may consume contract and token exports from the HTML packages, but must not load the custom-element registration bundle unless an application explicitly opts into using custom elements. Contracts and CSS tokens should have separately addressable exports so importing their data does not execute element registration.

The Go framework may describe a component by its stable contract ID and validated props in its page/schema protocol. It must not import npm code or embed browser runtime behavior in Go. The application frontend selects the React or custom-element adapter.

`npm/html-extension` is the independent npm source package. It does not belong inside `src/framework/`: it has a browser runtime, npm release lifecycle, and consumers outside the Go framework.

## 4. Component contracts

Each element has one canonical, machine-readable JSON contract plus concise human documentation. Contracts must define at least:

- stable component ID and semantic version;
- localized purpose and user-facing event meanings;
- content and named slot rules;
- props, types, allowed values, defaults, and validation behavior;
- events and payloads;
- accessibility role, accessible-name source, states, keyboard behavior, focus behavior, and announcements;
- semantic style tokens used;
- browser-specific extensions when a property maps to a native HTML attribute;
- conformance examples and expected outcomes.

Contract versions follow semantic compatibility rules. A change that alters a prop's meaning, defaults, accepted values, emitted events, content slots, or accessibility behavior is reviewed as an API change. The release tooling must reject an implementation that claims a contract version it does not satisfy.

The supplied `srs-button` contract is a useful starting point, not an API to copy verbatim. Its button meaning, content model, prop shape, activation event, disabled behavior, native `type`, and token references should be reviewed and then expressed under Feluqa IDs and names. Do not carry over `srs-button`, Serss-specific prefixes, or compatibility aliases into the new public API.

Illustrative Feluqa contract shape:

```json
{
  "contractId": "feluqa-button",
  "contractVersion": "1.0.0",
  "kind": "component",
  "purpose": {
    "en": "Activates an application action."
  },
  "content": {
    "kind": "text-or-localized-message",
    "required": true,
    "slot": "default",
    "accessibleName": true
  },
  "props": {
    "variant": {
      "type": "enum",
      "values": ["primary", "secondary", "quiet", "danger"],
      "default": "primary"
    },
    "size": {
      "type": "enum",
      "values": ["sm", "md", "lg"],
      "default": "md"
    },
    "disabled": { "type": "boolean", "default": false }
  },
  "platformExtensions": {
    "web": {
      "props": {
        "type": {
          "type": "enum",
          "values": ["button", "submit", "reset"],
          "default": "button"
        }
      }
    }
  },
  "events": {
    "activate": { "payload": {} }
  },
  "styleTokens": [
    "color.action.primary.background",
    "color.action.primary.foreground",
    "color.focus",
    "size.target.minimum",
    "shape.control.radius"
  ]
}
```

The contract schema, not the example above, will define required localized fields and validate exact property shapes. The contract is not a renderer instruction format: HTML, React, and future native implementations decide how to implement the same meaning using their platform's idioms.

## 5. Runtime design

### 5.1 Native browser responsibilities

Feluqa HTML elements add capabilities to HTML elements supported by the browser. They are not a second application renderer and do not recreate HTML controls from scratch where native elements already provide the required behavior.

- Prefer semantic native elements such as `button`, `input`, `select`, `details`, and `dialog` for their built-in behavior, keyboard handling, focus, and form integration.
- Use autonomous custom elements to compose, enhance, validate, or coordinate native elements where the browser has no suitable built-in capability.
- Keep component state in browser APIs and native element state wherever possible. Use narrowly scoped event handlers for behavior owned by an element.
- Do not adopt Lit's `ReactiveElement`, `LitElement`, reactive property scheduler, or whole-template rerendering for the HTML extension. Those solve a rendering problem owned by React/Inertia in `@feluqa/frontend`.
- React may update props and page state through the frontend adapter. An HTML custom element may expose attributes, properties, and DOM events as its browser-facing contract; the React adapter maps those to the same Feluqa component contract.
- Do not make the browser package import React, Inertia, or UI-SDK. Plain HTML pages must be able to use its components in the browser without the Feluqa frontend runtime.

The local `/home/yassine/Projects/Go/lit` checkout's root `LICENSE` says MIT. The inspected `lit-html@3.3.3`, `@lit/reactive-element@2.1.2`, and `lit-element@4.2.2` package manifests and source headers say BSD-3-Clause. Yassine reports that he has permission from Lit's creators to use selected code under MIT. Apply MIT only to copied portions covered by that permission, record its scope and the source map in Feluqa's fork, and leave the upstream checkout unchanged. Do not copy unrelated Lit modules or relicense source outside the grant.

Feluqa-authored code in `@feluqa/html-extension`, `@feluqa/html-elements`, and `@feluqa/html-blocks` is EPL-2.0, matching the Feluqa framework. The package-level license files carry EPL-2.0; Lit-derived files covered by the reported permission retain their separately authorized MIT scope.

The only Lit code candidate for the initial browser spike is the `lit-html` template renderer: its `html` tagged templates and efficient DOM-part binding may simplify authoring native-element enhancements. Copy it only if a concrete element needs that API; otherwise use native DOM and browser APIs directly. Do not copy `ReactiveElement`, `LitElement`, the reactive property scheduler, or the general component rerender lifecycle: React/Inertia already owns that rendering reactivity in `@feluqa/frontend`. Do not copy Lit's `css` runtime or property decorators for the first release; use component CSS files and native `observedAttributes`/DOM properties. Avoid the `lit` umbrella package, directives, SSR, hydration, React wrappers, context, task, localization, labs, and polyfills.
### 5.2 API goals

The Feluqa browser runtime should provide a small, stable API for:

- defining and registering a custom element;
- declaring observed attributes/properties and safe defaults;
- composing or enhancing native elements without unsafe string concatenation;
- declaring element styles and CSS custom-property theming hooks;
- attaching and cleaning up event listeners;
- reflecting selected properties to attributes where the contract requires it;
- reporting unknown or invalid contract values in a predictable way.

The authoring API should make it straightforward to define a custom element, its native-element composition, observed attributes, styles, and event behavior. A tagged template may be offered for DOM composition, but it must not imply Lit compatibility or require Lit's reactive lifecycle. Feluqa retains only browser helpers needed by Feluqa elements and supported extension authors.

### 5.4 DOM, rendering, and accessibility

- Prefer native HTML elements for controls and interaction semantics. A custom element should enhance or compose native elements, not replace native behavior without a demonstrated need.
- Keep ordinary content in light DOM when host styles, `lang`, `dir`, labels, forms, and application CSS must pass through naturally.
- Use Shadow DOM only when isolation provides a clear component benefit. Expose stable CSS custom properties and `::part` hooks, and document slot, form, direction, and theme behavior.
- Never place untrusted values into `innerHTML`. Build nodes and set text safely; define allow-lists for URL-bearing attributes.
- Preserve keyboard behavior, visible focus, screen-reader names and states, reduced motion, forced colors, browser zoom, and reflow at 200% text size.
- Use `ElementInternals` for form-associated custom elements only where browser support and fallback behavior are defined. Native form submission and validation must not be implied where they are not implemented.
- Server-provided markup must remain useful before enhancement. The runtime must not hide meaningful content while an element is undefined or not yet hydrated.

## 6. Tokens, themes, and icons

Tokens are semantic and platform-independent. Elements consume semantic tokens rather than hard-coded palette values. At minimum, the initial token system covers color roles, spacing, control and target sizes, typography, shape, borders, focus, elevation, and motion.

The CSS output supports Feluqa light and dark themes, forced-colors mode, reduced motion, directionality, and host theme overrides. Token names and custom properties are public APIs and are versioned accordingly.

The package provides a typed icon-name registry and Feluqa icon element/API. Component contracts refer to stable icon names rather than arbitrary filesystem paths or untrusted SVG markup. Icons are shipped locally, support accessible decorative and named modes, and identify direction-sensitive glyphs so RTL presentation can mirror only the appropriate icons.

The React adapter uses the same icon registry. A React-only icon implementation must not create a second, differently named catalogue.

## 7. Markdown, sanitization, and diagrams

`@feluqa/html-extension` provides optional, explicit browser entry points for Markdown and diagrams. These capabilities must be independently importable and loaded only when used, so a page that only uses buttons does not download the diagram engine.

### 7.1 Markdown pipeline

- Use the pinned `marked` implementation for Markdown-to-HTML conversion.
- Sanitize generated HTML with the pinned DOMPurify implementation before inserting it into the document.
- `marked` output is untrusted until sanitized. Never document or expose a convenience API that inserts raw parser output directly.
- Define safe URL protocols and safe handling for links, images, SVG, tables, code, and embedded content.
- Avoid remote script or stylesheet dependencies. Vendored/build-packaged assets are versioned with the npm release.
- The renderer accepts a target element or returns a safe `DocumentFragment`; it does not silently replace unrelated page content.

The current vendored files under `.github/pages/assets/vendor/` demonstrate useful local inputs for the package. They must be reviewed for versions, licenses, build provenance, security updates, and intended package exports before being moved or copied. Do not treat the website's existing copies as release-ready package assets automatically.

### 7.2 Mermaid pipeline

- Bundle or vendor a pinned Mermaid version and expose it as an optional lazy-loaded feature.
- Set Mermaid's strict security mode explicitly; never accept caller-controlled Mermaid configuration that weakens it.
- Provide Feluqa theme integration for light/dark colors and a bounded customization API for diagram palettes and strokes.
- Render diagrams inserted both at initial load and through an explicit update/observe API; avoid an unbounded global observer.
- Provide keyboard-accessible zoom and viewing controls, a useful text fallback, reduced-motion behavior, and predictable sizing on narrow screens.
- Sanitize or constrain generated SVG according to a documented policy before insertion. Add security tests for dangerous links, SVG attributes, and malformed diagrams.

Markdown and Mermaid are separate optional features. A consumer that only imports elements must not initialize either parser.

## 8. Website-builder readiness

The contracts and manifests are designed so the future Feluqa website builder can discover and compose elements without reverse-engineering implementation code. Each element manifest must expose builder-safe metadata:

- display name, description, icon, category, and documentation reference;
- contract ID and version;
- editable properties with labels, types, defaults, constraints, and safe choices;
- slot definitions and allowed child components;
- layout constraints and responsive behavior;
- preview support and an export/rendering strategy;
- capabilities that are unavailable in static or server-rendered output.

The builder saves a versioned declarative page tree, not arbitrary executable JavaScript. Runtime code is selected from installed, trusted elements. User-authored HTML, scripts, and arbitrary event handlers are outside the initial scope.

`html-blocks` provides curated page compositions built from these contracts. It does not change an element's contract or bypass its validation and accessibility rules.

## 9. Relationship to Filament and UI-SDK

Feluqa may adopt useful Filament component concepts, prop conventions, schema patterns, and interaction details. Public Feluqa contracts remain Feluqa-owned and must fit Feluqa's framework and product goals. Reuse requires an explicit source and license review; do not copy Filament implementation code or imply upstream compatibility without authorization and provenance.

UI-SDK is used only by the React implementation in `@feluqa/frontend`. Its accessible React primitives can implement the React adapter for a Feluqa contract. The custom-element adapter uses Feluqa's own runtime. Both adapters are checked against the same conformance cases, but their internal APIs need not be identical.

This boundary gives Feluqa a direct web component API for plain HTML and a React API suited to framework applications, while leaving a future native adapter possible without claiming native parity today.

## 10. Security and privacy

- Runtime code does not collect analytics, hardware identifiers, or personal data.
- Sanitization defaults to deny unsafe elements, attributes, URL schemes, and executable content.
- Markdown parsing, SVG/diagram rendering, and custom-element attributes are treated as untrusted input boundaries.
- No package loads code from a CDN at runtime by default.
- Security updates for vendored parsers and any retained forked runtime source are tracked and released through Feluqa's npm packages.
- Public APIs must not expose arbitrary HTML injection as a normal rendering shortcut.

## 11. Package and release expectations

Each npm package includes a standard npm manifest and Feluqa catalog metadata. Standard npm fields retain their standard meanings; Feluqa repository destinations live under `feluqa.repo` and optional `feluqa.mirrors`.

`@feluqa/html-extension` declares runtime and development dependencies separately. The runtime package has no dependency on React, UI-SDK, Inertia, Vite, or upstream Lit. Build tools, type checkers, and test browsers are development-only. Vendored libraries and forked code retain notices in the published package.

Build output should provide small entry points, for example:

```text
@feluqa/html-extension/runtime
@feluqa/html-extension/tokens.css
@feluqa/html-extension/contracts
@feluqa/html-extension/markdown
@feluqa/html-extension/mermaid
@feluqa/html-elements
@feluqa/html-elements/button
@feluqa/html-elements/styles.css
@feluqa/html-blocks
```

Exact export paths are finalized during implementation. Registration side effects are explicit: importing a contract or token must never register every custom element. Consumers may use an all-elements entry point when they consciously prefer convenience over bundle size.

All three npm packages have independent SemVer versions and release tags derived from their source directories. The Go framework's `go.mod` does not acquire npm dependencies. npm `dependencies` are used for actual runtime dependencies; `peerDependencies` are reserved for hosts that must provide a shared runtime such as React. The Feluqa-authored code is EPL-2.0; the Lit-derived files covered by the reported permission are MIT. The browser runtime has no dependency on React, UI-SDK, Inertia, Vite, or upstream Lit.

## 12. Conformance and quality gates

The package family must provide:

- JSON Schema validation for component contracts and block manifests;
- generated type declarations and icon-name types from canonical manifests;
- browser tests for registration, properties, events, keyboard, focus, forms, themes, RTL, and progressive enhancement;
- shared contract cases run against custom-element and React adapters where the behavior applies to both;
- accessibility checks supplemented by manual keyboard and assistive-technology review;
- visual checks in light, dark, forced-colors, reduced-motion, and narrow layouts;
- security tests for Markdown sanitization, link protocols, SVG, Mermaid, and unsafe attribute values;
- bundle checks that ensure optional Mermaid/Markdown code is absent from the base runtime entry point;
- dependency checks that fail if `lit`, `lit-html`, `lit-element`, or `@lit/*` is introduced as an installed runtime dependency;
- source-provenance and license checks for forked or vendored code.

Automated accessibility results are evidence, not certification. A contract can require behavior; each adapter must still prove it on its platform.

## 13. Delivery phases

1. **Foundation:** settle the contract schema, token vocabulary, MIT package metadata, native-element runtime API, and namespace.
2. **Runtime spike:** implement one native-element enhancement with observed attributes, styles, events, and progressive enhancement. Measure output size; do not implement a general reactive view renderer.
3. **First element:** adapt the button contract into a Feluqa-owned button element and its React/UI-SDK counterpart. Run the same contract cases against both.
4. **Core set:** add icon, text input, select, disclosure, and dialog components, choosing native controls where they meet the contract.
5. **Content tools:** package Markdown plus DOMPurify and add the independently loaded Mermaid integration with Feluqa themes and security cases.
6. **Blocks:** build the first website-builder blocks from the validated element catalogue.
7. **Native exploration:** only after web contracts and conformance are stable, evaluate whether any component warrants a native implementation.

No phase claims feature parity with Filament or native platforms before the relevant implementation and conformance work exists.

## 14. Decisions this specification makes

- Feluqa's Web Components and their contracts belong in npm package directories, outside the Go framework module.
- `npm/html-extension` is the shared browser runtime and contract foundation.
- `npm/html-elements` owns concrete Feluqa custom elements; `npm/html-blocks` owns higher-level compositions.
- Feluqa-authored HTML packages are EPL-2.0; selected copied Lit source is MIT under Yassine's reported grant. The upstream Lit checkout is not modified.
- Browser-native HTML owns control semantics and local state; React/Inertia owns reactive page rendering in `@feluqa/frontend`.
- React components may use UI-SDK but conform to Feluqa's shared contracts and tokens.
- Markdown, DOMPurify, and Mermaid are optional Feluqa browser capabilities, locally packaged, security-configured, and not loaded by basic components.
- Website-builder documents are declarative, validated component trees, never arbitrary executable scripts.

