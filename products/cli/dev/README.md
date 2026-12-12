# Feluqa Framework CLI

`feluqa-framework` runs contributor and release workflows for the Feluqa
framework. The application CLI lives in the separate `feluqa.com/cli` module.

Build with `go build -o feluqa-framework .` and place the binary on your PATH. Run
maintenance commands from the framework checkout:

```sh
feluqa-framework architecture:scan
feluqa-framework manifest:build
feluqa-framework repo:list
feluqa-framework recipe verify
feluqa-framework recipe release:check
feluqa-framework recipe release:publish --dry-run
FELUQA_STARTER_ROOT=../starter \
  feluqa-framework recipe starter:publish --version v0.1.0 --dry-run
```

## Production dependency check

Run BuildGuard from the application module against the same Go target and
build flags used for production:

```sh
feluqa-framework buildguard ./cmd/host
```

Use `feluqa-framework buildguard .` for an application whose main package is
at the module root. The command checks the host module requirements, resolved
package graph, and direct calls to development executables in reachable Go
source. It cannot infer executable names assembled at runtime. Run the check
for each production build configuration. The framework's `make check`,
`verify`, and release preflight run the guard on the framework package.

`main.go` boots Feluqa, `bootstrap/app.go` registers `feluqa.Options`,
and `commands/` contains native `feluqa.Command` implementations. Commands use
`feluqa.com/console`, whose console types alias Laravel Go types directly.

Set `FELUQA_FRAMEWORK_ROOT` to a framework checkout when running the manifest integration test.

## Publish the application starter

The `starter:publish` recipe verifies the web and console starters, checks the
clean `main` checkout and GitHub release prerequisites, then creates a stable
GitHub release for `feluqa/x-monorepo` under `starter/vX.Y.Z`. Set `FELUQA_STARTER_ROOT` to the starter
checkout and pass `--version vMAJOR.MINOR.PATCH`. Use `--dry-run` to run all
preflight steps without creating the release.
