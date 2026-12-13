# Package development

Feluqa packages own code and resources for one concept. A package may keep views, frontend pages,
components, templates, commands, routes, handlers, models, migrations, or policies beside its Go
implementation. Add subdirectories only when they clarify a real ownership boundary. Keep frontend
extensions under the owning package's `frontend/`; `@feluqa/frontend` discovers and packages them.
The separate ERP module owns its CRM and other business features. Simple sites can use `html/template`
through `site` without installing the React runtime.

Catalogued package roots have one npm-standard `package.json`. npm fields such as `name` and
`description` stay at the top level; Feluqa catalog data lives under `feluqa`:

```json
{
  "name": "@feluqa/billing",
  "description": "Billing capabilities for Feluqa.",
  "feluqa": {
    "name": {"en": "Billing"},
    "description": {"en": "Billing capabilities."},
    "icon": "lucide/receipt",
    "status": "experimental",
    "type": {
      "kind": "package",
      "target": "server",
      "category": "erp",
      "layer": 5
    }
  }
}
```

Do not repeat the repository release version or license in owner manifests. Nested Go implementation
packages inherit their nearest catalog owner's metadata and need a `doc.go`, not another manifest.
Go imports are the dependency declarations; `go.mod` identifies module paths and versions.

## Lifecycle resources

A Go package that contributes application resources exposes a `Provider() feluqa.Package`. Its
`Register(*feluqa.Registrar)` method registers only the resources that package owns, such as
commands, migrations, routes, services, events, handlers, or schedules. Feluqa's host includes
first-party providers automatically. Feluqa applications use `feluqa.Options.Packages`. Applications that start Laravel directly use
Laravel options instead.

## Go extensions

`go.mod` and `go.sum` are the only source of Go module paths and versions. An extension module's root
`package.json` declares the capabilities it provides, while the consuming app
selects its Go module path under the relevant Feluqa capability key:

```json
{
  "feluqa": {
    "crm": ["feluqa.com/extension-demo"]
  }
}
```

The extension root exports the conventional `New() sdk.Extension`. The extension implements
`ID()` and `Register(*feluqa.Registrar)` to satisfy Feluqa's `Package` contract. Its provider can then add package-owned
commands, migrations, routes, services, and other lifecycle contributions.

Adding a Go requirement alone does not compile the extension into an application. Add the module
with `go get`, select its module path in the app's package metadata, and add a generator directive to
an application Go file:

```go
//go:generate go run feluqa.com/sdk/cmd/feluqa-gen -output zz_feluqa_extensions_gen.go
```

Then run `go generate ./...` and build. The generator reads direct modules and module directories
from Go tooling, matches selected module paths against each module's root `package.json`
capabilities, and emits deterministic static imports and registrations. It rejects missing direct
modules and modules that do not provide the requested capability. Its `-check` mode rejects missing or stale generated
output. Those imports place extensions
in the compile graph; no Go import path or duplicate Go dependency list belongs in npm metadata.
Do not use dynamic Go plugins or extension-owned `init` functions for discovery.

The framework repository does not generate an extension registry for itself.
The generator's integration tests exercise isolated host applications. In an
application, run `go generate ./...` after changing the selected extension set;
the generated file belongs in the application package that imports the
extensions.


## Reference extension

The standalone [Feluqa Extension Demo](https://github.com/feluqa/x-monorepo/tree/main/examples/extension-demo) shows a complete module manifest, static SDK registration, and a Feluqa console command. It has its own Go module in the monorepo, so application authors can consume its tagged releases.
