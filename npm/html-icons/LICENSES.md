# Icon catalog license and provenance inventory

This file describes the current source groups in `icons/`. It is not a blanket
license for every SVG. Each redistributed icon must retain its own verified
source and license record in the generated icon manifest and release notices.

| Source directory | Upstream project | License status |
| --- | --- | --- |
| `icons/lucide/` | [Lucide](https://github.com/lucide-icons/lucide) | ISC; include the required license notice with redistributed assets. |
| `icons/heroicons/` | [Heroicons](https://github.com/tailwindlabs/heroicons) | MIT; include the required license notice with redistributed assets. |
| `icons/simple-icons/` | [Simple Icons](https://github.com/simple-icons/simple-icons) | The project is CC0, but this does not establish the license of every brand icon. Per-icon source/license metadata and trademark guidance must be checked. |
| `icons/custom/` | Feluqa custom artwork | Rights holder and redistribution grant must be recorded for every file before publication. |

The current source tree does not include a complete per-icon provenance
manifest. Therefore this package is private and is not ready for publication.
The icon build must exclude any asset whose source, license, attribution, or
trademark requirements are unknown. Generated output must include the exact
notices for the icons it contains.

Feluqa-authored package tooling and metadata are licensed under EPL-2.0. That
license does not change the license of third-party or custom SVG artwork.
