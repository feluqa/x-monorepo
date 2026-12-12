---
title: "Frontend"
description: "The shared `@feluqa/frontend` package provides the React and Inertia runtime"
---
The shared `@feluqa/frontend` package provides the React and Inertia runtime
and Vite integration. Application-owned pages and styles belong in this
starter's `resources/` tree.

```sh
npm ci
npm run typecheck
npm run build
```

Use the Node version in `.nvmrc`. Vite writes production assets to
`public/build`. For live reload, run `npm run dev` and start Go with
`FELUQA_DEV=1 go run .` in a second terminal.

The checked-in lockfile pins the frontend package version. Keep it synchronized
with the published frontend release; do not edit the lockfile by hand to refer
to an unpublished npm version.
