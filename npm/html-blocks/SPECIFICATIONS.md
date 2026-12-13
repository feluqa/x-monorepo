# `@feluqa/html-blocks` specification

**Status:** Proposed

`@feluqa/html-blocks` provides reusable HTML compositions for Feluqa
applications and the future website builder. A block combines existing
`@feluqa/html-elements` into a page section or layout; it is not another
primitive element library.

## Responsibilities

- Publish curated, composable sections and page templates.
- Define each block's editable data, slots, allowed child elements, responsive
  behavior, and preview information.
- Keep user content separate from executable code. Builder output is a
  declarative, versioned tree of trusted blocks and elements.
- Reuse element contracts, icon names, localization, and semantic design
  tokens from `@feluqa/html-elements`.
- Keep block styling scoped and composable, with documented theme behavior.

## Boundaries

`html-blocks` depends on `html-elements`; `html-elements` never depends on
`html-blocks`. Blocks must not redefine button, field, icon, or other primitive
contracts. They must not introduce a second localization or token system.

The package does not own a website renderer, visual editor, application router,
or user-authored JavaScript. Those are separate product capabilities and may
consume the declarative block metadata later.

## Block definition

Every block has a stable ID and version, purpose, localized display metadata,
editable properties with types/defaults/constraints, named slots and allowed
children, responsive constraints, token usage, and a safe rendering or preview
strategy. Breaking changes to saved block data require an explicit migration
plan before the website builder persists such data.

## Security and accessibility

Blocks inherit and preserve the accessibility and security guarantees of the
elements they compose. They must not inject arbitrary HTML, scripts, event
handlers, unsafe URLs, or unchecked SVG. Preview and published output must
preserve semantic headings, keyboard access, language and direction metadata,
focus behavior, and responsive reflow.
