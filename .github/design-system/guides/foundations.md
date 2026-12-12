# Foundations

[Design system](../README.md) / [Visual reference](../../index.html#design-system#foundations)

## Color

| Identity color | Value | Role |
| --- | --- | --- |
| Sail Orange | `#F53003` | Wordmark and expressive brand accents |
| Midnight Ink | `#020049` | Sail emblem and light-theme primary action |
| Sail Paper | `#F9F9F9` | The interior field of the color emblem |

Use [semantic tokens](../../assets/brand/tokens.css) in product components.
Use `--feluqa-text` on `--feluqa-surface` or `--feluqa-panel`, and pair
`--feluqa-action` with `--feluqa-on-action`. Orange works as a decorative
accent. Use the semantic text, link, and status colors for information people
need to read. Apply `data-theme="dark"` to the document element or an
independent region to select the dark palette.

## Typography

Use Manrope for page headings and Inter for interface and body copy when
the product provides those fonts. System fonts serve as fallbacks. The
distribution includes no font binaries and makes no remote font requests.

| Role | Starting size | Line height |
| --- | --- | --- |
| Page title | 2 rem | 1.15 |
| Section heading | 1.5 rem | 1.25 |
| Body and controls | 1 rem | 1.5 |
| Label and secondary text | 0.875 rem | 1.4 |

Use a system monospace stack for code, identifiers, or fixed-width data.
Keep prose around 65 characters per line. Allow translated labels to wrap.

## Spacing and layout

Use the 4 px spacing base through the CSS scale. Start with 16 px between
related elements, 24 px for card padding, and 48 px between page sections.
Allow grids to reduce to one column at narrow widths. Keep data tables in
a separately scrollable region if their columns need more room. Use logical
CSS properties so spacing works in both text directions.
