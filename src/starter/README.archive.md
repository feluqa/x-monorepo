# Feluqa starter kit

A Feluqa application built on Laravel for Go, with a Feluqa panel, an embedded HTML site,
a stateless JSON API, a console command, and SQLite. The Go module is `app`.

## Start locally

From the starter directory:

```sh
go mod tidy
go run . key:generate
go run . migrate
go run .
```

The key command creates `.env` from `.env.example`. Keep that file private.
Open `http://localhost:8000`. The demo panel is at `/panel`, the example API
at `/api/welcome`, and the health endpoint at `/up`.
Run `go run . app:about` to list these entry points.

The demo panel displays sample UI. Configure authentication and authorization
before adding business pages or data.

## Develop the frontend

The panel can use the framework's embedded bundle on first boot. For an app
build, select the Node version in `.nvmrc`, then run:

```sh
npm ci
npm run typecheck
npm run build
```

Vite writes the assets to `public/build`. For live reload, run `npm run dev`
in one terminal and `FELUQA_DEV=1 go run .` in another. If Air is installed,
`FELUQA_DEV=1 air` also restarts Go after source changes.

## Project layout

| Path | Responsibility |
| --- | --- |
| `main.go`, `bootstrap/` | Application entry point and provider registration |
| `commands/`, `config/` | Console commands and application configuration |
| `routes/`, `handlers/` | Route registration and request handling |
| `database/migrations/` | Application schema changes |
| `panels/` | Panel definitions |
| `resources/pages/` | Embedded HTML site |
| `resources/css/`, `resources/js/pages/` | App-owned Vite styles and Inertia pages |
| `public/`, `storage/` | Public assets and writable local data |
| `tests/feature/` | HTTP feature tests |

Add models, policies, seeders, jobs, and listeners in their own packages
when a feature needs them. Keep the `config/` directory beside the binary
in deployments so the site can read its configuration.

## Releases

`feluqa new <project-name>` downloads a stable tagged release of
`feluqa/feluqa` over HTTPS. Publish the pinned framework tag before releasing
this starter. The framework module is being prepared for `feluqa.com@v0.4.0`. The starter
still pins the published `@feluqa/frontend@0.3.0`, which checks the former Go
module path. Publish the updated frontend as `@feluqa/frontend@0.4.0`, update
the starter package manifest and lockfile, and publish the framework tag before
publishing a starter release.

Run `feluqa new <project-name> --web` for this starter, or
`feluqa new <project-name> --cli` for the console-only starter under
`templates/cli`. Both use `module app`.
