# Feluqa Website

This application serves the package catalog, versioned documentation, and Go
module discovery metadata for feluqa.com. Build the catalog with
`feluqa-framework manifest:build` from the framework checkout. Supply the
generated manifest and the tagged docs content as deployment inputs.

```sh
go run . -catalog /path/to/manifest.json -docs /path/to/docs \
  -packages /path/to/frontend/package.json,/path/to/erp/package.json
```

Contributors can add package documentation in the docs repository under
`v<version>/packages/<package-id>.md`. Package catalog entries have a
`/<package-id>/docs` page, with a link to the versioned framework guide when
a dedicated article is unavailable.
