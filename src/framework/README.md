<p align="center">
  <a href="https://feluqa.com/"><img src="https://raw.githubusercontent.com/feluqa/.github/main/assets/brand/logos/wordmark-color.png" alt="Feluqa" width="420"></a>
</p>

# Feluqa Framework

**Feluqa is an open-source Go framework for building back offices, internal
tools, and self-hosted business applications.**

Build a record browser, a customer portal, or an operational dashboard with
packages that share the same application lifecycle. Laravel for Go provides
the runtime, and the React and Inertia frontend renders Feluqa's panel UI.

- **Panels and permissions** organize application pages and control access.
- **Forms and tables** collect, validate, search, and present business records.
- **Actions and notifications** run workflows and report their outcomes.
- **Widgets and media** display metrics and manage uploaded files.
- **MCP integration** exposes configured application capabilities to agents.

[Get started](https://feluqa.com/docs) | [Application CLI](https://github.com/feluqa/cli) | [Extension demo](https://github.com/feluqa/extension-demo)

Feluqa `v0.4.x` targets Laravel for Go `v0.3.x`. See
[`feluqa.json`](feluqa.json) for the supported Laravel for Go series.

## Install the framework

```sh
go get feluqa.com@v0.4.0
```

```go
package main

import (
	"app/bootstrap"
	feluqa "feluqa.com"
)

func main() {
	feluqa.Run(bootstrap.Options())
}
```

## Shared frontend

Install [`@feluqa/frontend`](https://www.npmjs.com/package/@feluqa/frontend) in an application
that uses Feluqa's Inertia UI:

```sh
npm install @feluqa/frontend
```

```ts
import { defineConfig } from 'vite'
import feluqa from '@feluqa/frontend/vite'

export default defineConfig({
  plugins: [feluqa({ pages: 'resources/js/pages' })],
})
```

See [the frontend build guide](docs/frontend-build.md) for Vite, module page discovery, and
backend asset serving.

## Simple sites

Simple content sites can render HTML with their language's native template system. The Go `site`
package uses `html/template` and does not require React or the shared frontend package.

## Dependency security

For frontend work, use Node.js `26.15.0` from `.nvmrc` and npm `12.2.3`. Install Node with your
preferred version manager, then run `npm install --global npm@12.2.3`.

Review [WARNINGS.md](WARNINGS.md) and run `make security` before publishing. The release check needs
current npm registry advisory data; an unavailable audit is reported as unverified and fails the
strict check. A clean advisory audit does not prove that third-party code is benign.

## Contributor recipes

Install the [contributor CLI](https://github.com/feluqa/framework-cli) and run these commands from the framework root:

```sh
feluqa-framework
feluqa-framework recipe
feluqa-framework recipe verify
feluqa-framework recipe release:check
feluqa-framework recipe release:publish --dry-run
```

`recipe release:check` validates the Go and frontend code, checks the npm security report,
checks the active Node/npm versions against the project pins, builds the frontend into a scratch
directory, and regenerates the release timeline. If versions differ, it reports the required and
active versions and exits; select the required versions with your Node version manager, then rerun.
`recipe release:publish` repeats those checks, inspects the npm tarball, then publishes
`@feluqa/frontend`. Use `recipe release:publish --dry-run` to stop before publication. Generated timeline
files are written to `.feluqa/`.

## Contributing

Read the [contributor guides](https://github.com/feluqa/docs/tree/main/contributing).

## Need help?

[Report a bug or request a feature](https://github.com/feluqa/framework/issues/new).

## License

[Eclipse Public License 2.0](LICENSE).
