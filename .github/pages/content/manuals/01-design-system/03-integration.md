---
title: "Product integration"
description: "Copy a named preset from [assets/brand/manifest.json](../../../../assets/brand/manifest.json) into an application's `public/brand/` directory. Paths in each preset are relative to "
---
Copy a named preset from [assets/brand/manifest.json](../../../../assets/brand/manifest.json) into an application's `public/brand/` directory. Paths in each preset are relative to `assets/brand/`. Preserve their directory structure so all products can use the same URLs. A starter release can copy the `starter` preset at packaging time. Pin the source revision alongside the release inputs so builds are reproducible.

| Preset | Intended consumer |
| --- | --- |
| `starter` | Neutral defaults for a new application |
| `product` | Product surfaces that also need square emblem variants |
| `website` | Feluqa's website, with its own social image |

For example, after copying the descriptor's selected files:

```html
<link rel="icon" href="/brand/icons/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/brand/icons/apple-touch-icon.png">
<link rel="stylesheet" href="/brand/tokens.css">
<img src="/brand/logos/wordmark-color.png" width="160" alt="Feluqa">
```

Each application owns its static routing and can replace the default branding with its own. Shared assets are served from the application's own `public` directory. The preset JSON is a copy allowlist. Editorial images, design guides, and working sources stay outside the presets.

For a release, validate each declared path, copy the selected preset from the pinned checkout, and check the resulting favicon, header, and social preview. The [integrated design-system page](/docs/design-system/identity/) doubles as a visual comparison when updating the source revision.
