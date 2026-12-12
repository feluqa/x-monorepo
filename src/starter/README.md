# Feluqa

Feluqa is an open-source Go framework for building self-hosted back offices,
internal tools, and business applications. It gives application teams focused
packages for composing business workflows while keeping the application in Go.

Laravel for Go provides the runtime foundation. Feluqa adds the application
framework around it: package lifecycle registration, authentication, forms,
tables, actions, permissions, media, notifications, panels, and Model Context
Protocol (MCP) integration.

- Build business interfaces with [panels](https://feluqa.com/panel/docs),
  [forms](https://feluqa.com/forms/docs),
  [tables](https://feluqa.com/tables/docs), and
  [actions](https://feluqa.com/actions/docs).
- Add framework capabilities through Go packages that register application
  resources such as commands, routes, and migrations.
- Use the shared [@feluqa/frontend](https://www.npmjs.com/package/@feluqa/frontend)
  React and Inertia integration, or render a simple content site with Go's
  `html/template` package.

This repository is the web application starter downloaded by
`feluqa new <project-name> --web`. It demonstrates a Feluqa site, API endpoint,
read-only panel, SQLite migrations, and application console command. It creates
standalone applications; it does not scaffold ERP modules. CRM and other ERP
capabilities belong to the ERP product in `products/erp/`.

## Install the CLI

After the CLI and its required framework version have tagged releases, install
the application CLI with Go:

```sh
go install feluqa.com/cli@latest
```

Make sure Go's install directory (`$(go env GOPATH)/bin`, unless `GOBIN` is set)
is on your `PATH`. Check the installation with:

```sh
feluqa new --help
```

## Create an application

Once a `starter/vX.Y.Z` release of `feluqa/x-monorepo` is available, create and run a web
application:

```sh
feluqa new company-portal --web
cd company-portal
go mod tidy
go run . key:generate
go run . migrate
go run .
```

`key:generate` creates `.env` from `.env.example`; keep `.env` private. The
application serves at `http://localhost:8000` by default:

- `/` serves the embedded HTML site.
- `/panel` serves the read-only demonstration panel.
- `/api/welcome` serves the sample JSON endpoint.
- `/up` is the health endpoint.

The demonstration panel is public and read-only. Configure authentication,
authorization, and production secrets before using it with business data.

## Build the frontend

The panel uses `@feluqa/frontend`. Use the Node version in `.nvmrc`, then
install dependencies and build the app assets:

```sh
npm ci
npm run typecheck
npm run build
```

Vite writes assets to `public/build`. For live reload, run `npm run dev` in one
terminal and `FELUQA_DEV=1 go run .` in another.

## Learn Feluqa

Read the [versioned application guides](https://feluqa.com/docs/v0.4.0) for
application boot, routes, migrations, commands, extensions, frontend work, and
deployment. The [Feluqa project vision](https://feluqa.com/prologue/vision)
explains the product family and its roadmap. Each framework package has its own
reference documentation at `feluqa.com/<package>/docs`.

## License

This starter is licensed under the Eclipse Public License 2.0. See
[LICENSE](LICENSE).
