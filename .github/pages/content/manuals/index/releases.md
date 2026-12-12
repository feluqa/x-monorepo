---
title: "Releases"
description: "The starter's Go module requires Feluqa Framework `v0.4.0`. The module path is"
---
## Framework and starter versions

The starter's Go module requires Feluqa Framework `v0.4.0`. The module path is
`feluqa.com`; the application module remains `app`. Publish the framework tag
before publishing a starter tag so `go mod tidy` can resolve the pinned API.

The web starter's current npm lockfile pins the last published
`@feluqa/frontend` version. Publish the compatible frontend package first,
then update the starter's `package.json` and `package-lock.json` together
before tagging the starter.

`feluqa new <name> --web` downloads the `feluqa-starter.zip` asset from a `starter/vX.Y.Z`
release of `feluqa/x-monorepo`. The CLI release and starter release must therefore be
coordinated.

## Deployment

Build the application with `go build -o feluqa-app .`. Keep the `config/`
directory beside the executable. Provide production values for `.env` or the
configured environment, protect `APP_KEY`, and place the SQLite file and other
writable application state in persistent storage.

Build frontend assets with the pinned Node toolchain before deployment when
using app-specific pages or styles. Do not deploy development credentials or
`.env` files inside a public web root.
