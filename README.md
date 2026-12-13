<p align="center">
  <a href="https://feluqa.com/"><img src=".github/assets/brand/logos/wordmark-color.png" alt="Feluqa" width="420"></a>
</p>


Feluqa is a Go framework and product ecosystem maintained in
[feluqa/x-monorepo](https://github.com/feluqa/x-monorepo).

| Directory | Responsibility |
| --- | --- |
| [src/framework](src/framework/) | Go framework and React frontend |
| [starter-kits/web-app](starter-kits/web-app/) | Feluqa web application scaffold, with optional ERP modules |
| [starter-kits/cli-app](starter-kits/cli-app/) | Console-only Go application scaffold |
| [starter-kits/html-app](starter-kits/html-app/) | Standalone HTML, CSS, JavaScript, and Vite scaffold |
| [products/cli/main](products/cli/main/) | Application developer CLI |
| [products/cli/dev](products/cli/dev/) | Contributor and release CLI |
| [products/erp](products/erp/) | ERP platform with CRM |
| [sites/www.feluqa.com](sites/www.feluqa.com/) | Website, package catalog, docs delivery, and Go import metadata |
| [docs](docs/) | Versioned documentation |
| [examples](examples/) | Application and extension examples |
| [other](other/) | Experiments outside the distribution tree |
| [.github](.github/) | Shared branding and GitHub organization files |

Each Go module builds independently with `GOWORK=off`. The framework and
frontend release separately. Contributor CLI packages stay outside production
application dependency graphs.

See [the release map](docs/contributing/monorepo.en.md) for tag names, Go module
paths, and the starter artifact.

Split destinations are declared in `feluqa.repo` and optional
`feluqa.mirrors`. Run `feluqa-framework repo:list` to see each destination and
its source path. The split READMEs describe their own projects, with shared
branding supplied by the `feluqa/.github` repository.
