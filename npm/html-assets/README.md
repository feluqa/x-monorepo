# @feluqa/html-assets

Source catalogs and build-time selection tools for Feluqa icons,
illustrations, and fonts. The package is private until source review is
complete for the collections that are intentionally excluded from the
generated manifest.

## Catalog coverage

`manifest.json` contains per-file source paths, SHA-256 checksums, source
collection licenses, and required notices for the Lucide and Heroicons SVGs
currently eligible for selection. `icons/simple-icons/` remains excluded until
per-brand source, license, and trademark metadata is reviewed. Custom artwork
remains excluded until its rights holder and redistribution grant are
recorded. Unlisted files cannot be selected by the build tool.

Regenerate the reviewed collection manifest after changing source files:

```sh
npm run manifest:generate
```

Select a deterministic set of assets for an application build:

```sh
node scripts/build-assets.mjs \
  --out public/assets/feluqa \
  --icons lucide/home,lucide/search,heroicons/academic-cap
```

Use `--all` only when an application intentionally accepts the complete
eligible catalog size. The generated directory contains an SVG sprite,
`feluqa-assets.json`, and `LICENSES.md` with notices limited to the selected
files. The manifest exposed to applications contains logical names and
generated filenames, not source filesystem paths.

The generator validates provenance checksums, XML structure, SVG element and
attribute allow-lists, and unsafe references. It rejects unknown names, source
changes without a regenerated provenance record, malformed SVG, and missing
notices. Fonts and raster illustrations are copied only after file-signature
validation and are included only when their provenance is present in the
manifest.
