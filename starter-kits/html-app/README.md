# Feluqa HTML app starter

A Feluqa HTML application built with browser-native HTML, CSS, and JavaScript.
It uses `@feluqa/html-elements` from npm and its Vite integration; it does not
require Go, React, Inertia, or a backend. The page demonstrates
`<feluqa-icon>` directly in its HTML.

## Development

Install Node.js `26.15.0` and npm `12.2.3`, then run:

```sh
npm ci
npm run dev
```

## Production build

```sh
npm run build
```

Vite writes the complete deployable site to `dist/`. Deploy that directory to
any static host. The Vite plugin imports Feluqa element registration and
styles, and selects the icon assets used by the page. It does not load React,
Inertia, or the complete icon catalog. Add `@feluqa/html-blocks` only when the
application uses a published block from that package.

The HTML elements npm package is currently planned and not yet published. This
starter cannot be installed or released until `@feluqa/html-elements@0.1.0`
and its Vite export are published and `package-lock.json` is generated from
that registry release.
