# @feluqa/html-blocks

Declarative, versioned page-section definitions for Feluqa applications. Each
block describes its editable data, allowed native composition, slots,
responsive behavior, design tokens, preview sample, and accessibility guidance.
Block content is data; the package provides no renderer or editor.

The initial catalogue contains a hero section and a feature grid. Both compose
native semantic elements and `<feluqa-icon>` without storing arbitrary HTML,
scripts, event handlers, or SVG markup. Applications that consume these blocks
also install the compatible `@feluqa/html-elements` package.

```json
{
  "dependencies": {
    "@feluqa/html-elements": "^0.1.0",
    "@feluqa/html-blocks": "^0.1.0"
  }
}
```

Import the manifest or an individual definition through its public export:

```ts
import blockManifest from '@feluqa/html-blocks/manifest.json';
import hero from '@feluqa/html-blocks/hero.json';
```

Run `npm run validate` before packing. The check rejects duplicate IDs,
unreviewed child elements, unknown property bindings, unsupported tokens, and
unsafe link defaults. The package remains private until the element package
release gate and a versioned block rendering contract are ready.
