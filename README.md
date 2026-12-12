# Feluqa

Feluqa is a Go framework and product ecosystem maintained in
[feluqa/x-monorepo](https://github.com/feluqa/x-monorepo).

| Directory | Responsibility |
| --- | --- |
| [src/framework](src/framework/) | Go framework and React frontend |
| [src/starter](src/starter/) | Web and console templates used by `feluqa new` |
| [products/cli](products/cli/) | Application developer CLI |
| [products/framework-cli](products/framework-cli/) | Contributor and release CLI |
| [products/erp](products/erp/) | ERP platform with CRM |
| [products/www.feluqa.com](products/www.feluqa.com/) | Website, package catalog, docs delivery, and Go import metadata |
| [docs](docs/) | Versioned documentation |
| [examples](examples/) | Application and extension examples |
| [other](other/) | Experiments outside the distribution tree |
| [.github](.github/) | Repository-wide GitHub configuration and assets |

Each Go module builds independently with `GOWORK=off`. The framework and
frontend release separately. Contributor CLI packages stay outside production
application dependency graphs.

See [the release map](docs/contributing/monorepo.en.md) for tag names, Go module
paths, and the starter artifact.
