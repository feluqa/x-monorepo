---
title: "Extensions"
description: "Feluqa extensions are separate Go modules. An extension exports `New() sdk.Extension`,"
---
Feluqa extensions are separate Go modules. An extension exports `New() sdk.Extension`,
returns its Feluqa ID, and registers owned resources through `feluqa.Registrar`.
The application selects an extension ID in its root `package.json`; the static
generator writes the imports and registrations into the application source.

See the standalone [Feluqa Extension Demo](https://github.com/feluqa/x-monorepo/tree/main/examples/extension-demo)
for a complete module and CLI command. From an application root:

```sh
go get feluqa.com/extension-demo@v0.1.0
go generate ./...
go run . billing:status
```

The extension's Feluqa ID is `billing`, so select it under the matching
capability, for example `feluqa.crm`. Generated registration is static; no
runtime module scanning is required.
