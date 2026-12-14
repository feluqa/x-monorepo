# Local browser modules

The application loads these pinned browser ESM files from this directory. It
does not fetch executable libraries from a CDN.

| Library | File | Version | License |
| --- | --- | --- | --- |
| Marked | `marked.mjs` | 16.4.2 | MIT, notice in the source header |
| DOMPurify | `dompurify.mjs` | 3.4.18 | Apache-2.0 / MPL-2.0, notice in the source header |
| Mermaid | `mermaid.esm.min.mjs` | 12.4.1 | MIT, see `mermaid.LICENSE` and `mermaid.THIRD_PARTY_NOTICES` |

`src/js/ecmas.js` loads Marked and DOMPurify when a Markdown manual opens. It
loads Mermaid only when that page contains a Mermaid code block. Keep the
upstream files and notices together when moving or updating this directory.

Mermaid is bundled from the official 12.4.1 npm release. Its package metadata
identifies the project and MIT license; the release bundle's third-party
notices are included here.
