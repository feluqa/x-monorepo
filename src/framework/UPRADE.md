# Feluqa upgrade and release process

This document describes the current update workflow and the release and upgrade
automation Feluqa still needs. The filename is retained as it currently exists.

## Current state

Feluqa does not yet provide an application upgrade command or a self-updater
for either CLI. Applications use Go and npm directly:

- `feluqa.com` is the Go framework module. Its `panel/dist` directory is
  embedded into the framework with `go:embed`, so a Go module release contains
  the bundle committed at that release tag.
- `@feluqa/frontend` is a separate npm package. The framework version in
  `feluqa.json` is synced to the frontend package version with `make sync`.
- `feluqa new` creates an application from a starter. It does not upgrade an
  existing application.
- `feluqa-framework` has contributor and release checks. Its current
  `release:publish` recipe publishes `@feluqa/frontend`; Go module tagging and
  publication are separate manual steps.

For an application that uses the embedded panel bundle, updating the Go module
updates the framework code and its embedded bundle together:

```sh
go get feluqa.com@vX.Y.Z
go mod tidy
go build ./...
```

`go get feluqa.com@v0.3.0` requests version `v0.3.0`; it does not request a
newer framework release. Use an explicit newer version, such as
`go get feluqa.com@v0.4.0`, or run `go get -u feluqa.com` to upgrade to the
latest available version.

An application with its own `public/build` uses that Vite build in preference
to the embedded fallback. Updating `feluqa.com` alone does not update that
application's frontend. Update its `@feluqa/frontend` dependency and lockfile,
then rebuild the assets:

```sh
npm install @feluqa/frontend@X.Y.Z
npm run build
```

The Go and npm versions currently follow the same Feluqa release number, but
they are separate artifacts. `go get` does not edit `package.json` or the npm
lockfile.

## Current release steps

The current release guide in `docs/releasing.md` is authoritative. In summary:

1. Set the framework version and supported Laravel for Go series in
   `feluqa.json`.
2. Run `make sync` to copy the framework version to the frontend package and
   lockfile.
3. Add the release notes and run `feluqa-framework recipe release:check`.
4. Commit and tag the Go source, then publish the Go module.
5. Run `feluqa-framework recipe release:publish` to publish
   `@feluqa/frontend` to npm.

There is an important bundle verification gap in this workflow. The release
recipe builds the frontend into a temporary directory, then checks that the
tracked `panel/dist` has no local diff. It does not compare the temporary build
with `panel/dist`. A stale embedded bundle can therefore pass that check if it
is already committed. `make check` runs `make web` before checking the tracked
bundle, but the release recipe does not currently do that.

Until this gap is closed, release maintainers must run the embedded bundle
build before committing and tagging a Go release:

```sh
make web
git diff --check
git diff -- panel/dist
```

Review and commit any generated `panel/dist` changes with the framework source.
The bundle in the tagged Go module then matches the source used to make that
release. Do not assume that a scratch build or the npm publication updates the
embedded files in an already tagged Go module.

## Release process to implement

The contributor CLI should own one coordinated release preflight and prepare
flow for the Go framework and its frontend artifacts:

1. Select one Feluqa release version and synchronize the framework, frontend
   package, and release metadata from that version.
2. Resolve and validate the exact frontend dependency graph and lockfile used
   for the release. When `@feluqa/frontend` requires `@feluqa/html-elements`,
   publish a compatible `html-elements` version before publishing the frontend
   version that depends on it.
3. Build the npm package and the embedded panel bundle from the same checked-out
   source revision and pinned toolchain.
4. Compare the newly built embedded bundle with `panel/dist`. The check must
   fail on any missing, stale, or unexpected file; it must not only check for a
   pre-existing Git diff.
5. Run Go and frontend checks against those exact release inputs. Record the
   framework version, npm package versions, Inertia contract version, source
   revision, and embedded bundle digest in generated release metadata.
6. Prepare generated files and report the complete diff before tagging. The
   generated `panel/dist` must be part of the Go module tag, not only an
   uncommitted CI artifact.
7. Publish npm dependencies in dependency order, publish
   `@feluqa/frontend`, then tag and publish the Go module and create its GitHub
   release from the same committed revision. The precise order can change if
   the release pipeline guarantees that every referenced npm version is
   already available before consumers install it.

The contributor CLI should stop the release if the Go source, embedded bundle,
frontend package, lockfile, or generated release metadata disagree. A GitHub
release attachment may include the source or other release artifacts, but it
does not replace the bundle embedded in the Go module tag.

## Application upgrade command to implement

The app-facing `feluqa` CLI should eventually provide an explicit command such
as:

```sh
feluqa upgrade
feluqa upgrade vX.Y.Z
```

It should inspect the application Go module, `package.json`, npm lockfile, and
current build configuration; determine compatible Feluqa Go and npm versions;
update Go and npm declarations together; install the declared npm graph; and
rebuild `public/build` when the application uses the Feluqa frontend. It should
show the proposed changes and report commands needed for application-specific
checks or migrations. It must not imply that `go get` alone updates npm assets.

The command should also handle a Go-only application that uses the embedded
bundle: in that case it updates the Go module and verifies the Go build without
requiring Node or npm. A plain HTML application should update only the npm
packages it actually uses. Applications using a custom frontend build should
rebuild that build after package updates.

The upgrade command is planned; it is not available today. Until it exists,
application maintainers perform the Go and npm update steps separately and
review both lockfiles and generated build output.
