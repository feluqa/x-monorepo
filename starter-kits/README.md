# Feluqa starter kits

Starter-kit names describe the project the developer is creating. They do not
name the framework that may be used inside the generated project.

| Kit | Creates | Availability |
| --- | --- | --- |
| [`web-app`](web-app/) | A Go web application using Feluqa; ERP modules are optional | Included |
| [`cli-app`](cli-app/) | A console-only Go application using Feluqa commands | Included |
| [`html-app`](html-app/) | A Feluqa HTML application using `@feluqa/html-elements` and Vite | Source present; npm release pending |
| `erp-module` | An installable ERP capability such as CRM or scraping | Planned |
| `product` | An independently versioned Feluqa product application | Planned |

The HTML app uses `@feluqa/html-elements` from npm with its Vite integration.
It needs no Go, React, Inertia, or backend. The kit is not release-ready until
the HTML elements npm package and its Vite export are published and its npm
lockfile is generated.

The `feluqa new` CLI downloads the starter release archive and extracts only
the selected kit. The contributor CLI verifies the kits before publishing the
archive. Keep each kit self-contained so its generated project can be used
without cloning this monorepo.
