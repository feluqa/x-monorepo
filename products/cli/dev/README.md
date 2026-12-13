<p align="center">
  <a href="https://feluqa.com/"><img src="https://raw.githubusercontent.com/feluqa/.github/main/assets/brand/logos/wordmark-color.png" alt="Feluqa" width="420"></a>
</p>

# Feluqa Framework CLI

**Verify Feluqa projects, inspect their architecture, and prepare releases.**

`feluqa-framework` runs contributor workflows. For creating applications, use
the [Feluqa CLI](https://github.com/feluqa/cli).

## Install

Clone this repository and run `go build -o feluqa-framework .` from its root.
Put the resulting binary on your `PATH`.

## Verify a framework checkout

Run the following from the root of the framework checkout:

```sh
feluqa-framework architecture:scan
feluqa-framework manifest:build
feluqa-framework recipe verify
feluqa-framework recipe release:check
feluqa-framework recipe release:publish --dry-run
```

Run `feluqa-framework recipe` to list workflows. Run
`feluqa-framework repo:list` in a Git checkout to see the release destinations
declared by its package manifests.

## Check a production build

Run the dependency guard from the application directory with the build flags
and target used in production. For an application whose main package is at
the module root, run:

```sh
feluqa-framework buildguard .
```

Use `./cmd/host` as the target if the application entry point lives there.
The guard checks the module requirements, the resolved dependency graph, and
direct calls to development executables.

## Verify a starter release

```sh
feluqa-framework recipe starter:publish --starter-root /path/to/x-monorepo/starter-kits/web-app \
  --version v0.1.0 --dry-run
```

Use `--dry-run` for the release checks. See the
[framework release guide](https://github.com/feluqa/framework/blob/main/docs/releasing.md)
for the release process.

## Contributing

Read the [contributor guides](https://github.com/feluqa/docs/tree/main/contributing).

## Need help?

[Report a bug or request a feature](https://github.com/feluqa/framework-cli/issues/new).

## License

[Eclipse Public License 2.0](LICENSE).
