# Vendored browser ESM libraries

This directory contains the pinned browser ESM sources used by optional
`@feluqa/html-elements` features. Keep these files in the package source so
builds and deployed applications do not fetch executable libraries from a CDN
or depend on files outside the package.

| Library | Vendored source | Version | License |
| --- | --- | --- | --- |
| Marked | `marked.mjs` | 16.4.2 | MIT, notice in source header |
| DOMPurify | `dompurify.mjs` | 3.4.18 | Apache-2.0 / MPL-2.0, notice in source header |
| Mermaid | `mermaid.esm.min.mjs` (single-file bundle) | 12.4.1 | MIT, see `mermaid.LICENSE` and `mermaid.THIRD_PARTY_NOTICES` |

The Mermaid file is bundled from the official 12.4.1 npm ESM distribution with
esbuild 0.28.2 into one self-contained ESM file. It has no relative module
imports or runtime CDN requests. Keep this bundle and its upstream license and
third-party notices together. Mermaid is an optional feature and should be
dynamically imported so its code is absent from builds that do not use diagrams.

When updating a library, pin an exact upstream release, replace the complete
browser bundle, and retain all upstream license and third-party notices. Verify the ESM has no external imports and record the
source and bundler releases in this README.
