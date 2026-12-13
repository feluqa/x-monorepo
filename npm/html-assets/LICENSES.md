# HTML asset license and provenance inventory

This file records known source groups in `icons/`; it is not a blanket license
for every asset. Each redistributed icon, illustration, or font must retain
its verified source and license record in the asset manifest and release
notices.

| Source directory | Upstream project | License status |
| --- | --- | --- |
| `icons/lucide/` | [Lucide](https://github.com/lucide-icons/lucide) | ISC; include the required license notice with redistributed assets. |
| `icons/heroicons/` | [Heroicons](https://github.com/tailwindlabs/heroicons) | MIT; include the required license notice with redistributed assets. |
| `icons/simple-icons/` | [Simple Icons](https://github.com/simple-icons/simple-icons) | The project is CC0, but this does not establish the license of every brand icon. Per-icon source/license metadata and trademark guidance must be checked. |
| `icons/custom/` | Feluqa custom artwork | Rights holder and redistribution grant must be recorded for every file before publication. |

`manifest.json` records per-file source paths, SHA-256 checksums, source-group
licenses, and notice identifiers for the currently eligible Lucide and
Heroicons files. Simple Icons and custom art are intentionally absent until
their individual provenance and rights have been reviewed. The package stays
private until those excluded source files and all release notices have passed
review. The build refuses to select any file that is absent from the manifest.
Generated output includes notices for the exact selected assets.

Feluqa-authored package tooling and metadata are licensed under EPL-2.0. That
license does not change the license of third-party or custom SVG artwork.
