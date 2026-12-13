<p align="center">
  <a href="https://feluqa.com/"><img src="https://raw.githubusercontent.com/feluqa/.github/main/assets/brand/logos/wordmark-color.png" alt="Feluqa" width="420"></a>
</p>

# Feluqa

**Start a Feluqa web application with a working site, API endpoint, and panel.**

The starter includes SQLite migrations, an application console command, and a
React and Inertia frontend. Use it for an internal tool, a customer portal, or
a business workflow built on the [Feluqa Framework](https://github.com/feluqa/framework).

[Application guides](https://feluqa.com/docs/v0.4.0) | [Feluqa CLI](https://github.com/feluqa/cli)

## Install the CLI

Clone the [Feluqa CLI](https://github.com/feluqa/cli), build it by running
`go build -o feluqa .` from the CLI checkout, and put the binary on your
`PATH`. Run `feluqa new --help` to check the installation.

## Create an application

With a published starter release, create and run a web application:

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
deployment. Each framework package has reference documentation at
`feluqa.com/<package>/docs`.

## License

This starter is licensed under the Eclipse Public License 2.0. See
[LICENSE](LICENSE).
