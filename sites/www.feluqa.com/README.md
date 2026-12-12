<p align="center">
  <a href="https://feluqa.com/"><img src="https://raw.githubusercontent.com/feluqa/.github/main/assets/brand/logos/wordmark-color.png" alt="Feluqa" width="420"></a>
</p>

# Feluqa Website

**The application behind [feluqa.com](https://feluqa.com/).**

It serves the package catalog, versioned documentation, and Go module
discovery metadata for the Feluqa ecosystem.

## Run locally

Generate a catalog with `feluqa-framework manifest:build` in a
[framework checkout](https://github.com/feluqa/framework). Supply that
catalog and a [documentation checkout](https://github.com/feluqa/docs) to
the website:

```sh
go run . -catalog /path/to/manifest.json -docs /path/to/docs
```

The server listens on `127.0.0.1:8080` by default. Use `-listen` to change
the address and `-packages` to add a comma-separated list of package manifests
to the catalog.

Package documentation is served at `/<package-id>/docs`. Its source belongs
under `v<version>/packages/<package-id>.md` in the documentation repository.

## Contributing

Read the [contributor guides](https://github.com/feluqa/docs/tree/main/contributing).

## Need help?

[Report a bug or request a feature](https://github.com/feluqa/www.feluqa.com/issues/new).
