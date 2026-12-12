# Feluqa X-MONOREPO

| Directory | Contents |
| --- | --- |
| [framework](framework/) | Go framework and shared frontend package |
| [cli](cli/) | Application scaffolding with `feluqa` |
| [framework-cli](framework-cli/) | Contributor workflows with `feluqa-framework` |
| [docs](docs/) | Versioned Feluqa documentation |
| [extension-demo](extension-demo/) | Standalone example of a Feluqa Go extension |
| [erp](erp/) | Experimental ERP module with CRM under `modules/crm` |
| [feluqa](feluqa/) | Go application starter for `feluqa new` |
| [www.feluqa.com](www.feluqa.com/) | Package catalog, versioned docs, and Go import metadata |

Each Go module is independent. Applications resolve published dependencies.
The [project vision](docs/prologue/vision.en.md) describes the product roadmap.
Each repository and catalogued package declares its identity in `package.json`;
the shared [manifest contract](docs/contributing/package-manifests.en.md) keeps
the website and tooling catalogs data-driven.
