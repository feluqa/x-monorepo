# Vendored browser ESM libraries

This directory contains the pinned browser ESM sources used by optional
`@feluqa/html-elements` features. Keep these files in the package source so
builds and deployed applications do not fetch executable libraries from a CDN
or depend on files outside the package.

| Library | Vendored source | Version | License |
| --- | --- | --- | --- |
| Marked | `marked.mjs` | 16.4.2 | MIT, notice in source header |
| DOMPurify | `dompurify.mjs` | 3.4.18 | Apache-2.0 / MPL-2.0, notice in source header |
| Mermaid | `mermaid.esm.min.mjs` and `chunks/mermaid.esm.min/*.mjs` | 12.4.1 | MIT, see `mermaid.LICENSE` and `mermaid.THIRD_PARTY_NOTICES` |

Mermaid's entry uses relative imports from the sibling `chunks/mermaid.esm.min/`
directory. Preserve the entry and its complete `.mjs` chunk tree together when
copying, packaging, or bundling it. The source map files are not needed at
runtime. Mermaid is an optional feature and should be dynamically imported so
its code is absent from builds that do not use diagrams. The complete local
module graph must resolve during the build; runtime network access is not part
of the feature.

When updating a library, pin an exact upstream release, replace its complete
required browser module graph, and retain all upstream license and third-party
notices. Verify relative imports resolve and record the source release in this
README.
