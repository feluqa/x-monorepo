---
title: "Monorepo"
description: "All active source lives in [feluqa/x-monorepo](https://github.com/feluqa/x-monorepo)."
---
All active source lives in [feluqa/x-monorepo](https://github.com/feluqa/x-monorepo).
Go modules, the npm frontend, applications, and release artifacts retain
independent versions. Work in each module directory with `GOWORK=off`.

| Release | Source directory | Tag or artifact |
| --- | --- | --- |
| Go framework (`feluqa.com`) | `src/framework/` | `src/framework/vX.Y.Z` |
| Developer CLI (`feluqa.com/cli`) | `products/cli/main/` | `products/cli/main/vX.Y.Z` |
| Contributor CLI (`feluqa.com/framework-cli`) | `products/cli/dev/` | `products/cli/dev/vX.Y.Z` |
| ERP (`feluqa.com/erp`) | `products/erp/` | `products/erp/vX.Y.Z` |
| Website (`feluqa.com/website`) | `sites/www.feluqa.com/` | `sites/www.feluqa.com/vX.Y.Z` |
| Extension demo (`feluqa.com/extension-demo`) | `examples/extension-demo/` | `examples/extension-demo/vX.Y.Z` |
| Application starter | `src/starter/` | `starter/vX.Y.Z`, with `feluqa-starter.zip` |
| React frontend | `src/framework/frontend/` | `@feluqa/frontend` on npm |
| Documentation | `docs/` | Versioned content deployed with the website |

Product CLI sources are grouped under `products/cli/`. Each CLI has its own
Go module, and the contributor CLI stays outside application dependency
graphs. First-party sites live under `sites/` and use their public hostnames.
Repository-level GitHub configuration lives at `.github/`.

A release unit declares its primary Git destination in `feluqa.repo` and any
secondary Git destinations in `feluqa.mirrors`.
The source path comes from the location of its manifest. Run
`feluqa-framework repo:list` to inspect the declarations. Contributions go
to the monorepo. Split destinations are intended for read-only releases.

The website serves four-field `go-import` metadata for the Go modules. The
fourth field maps the public module path to the correct directory. Go 1.25 and
later understand that metadata. Feluqa requires a newer Go version already.

A starter release packages only the tracked files under `src/starter/` at the
verified revision. The CLI looks up the newest published stable starter release
and downloads its ZIP asset. It selects the web template or the
`templates/cli/` contents before extraction. Framework and product releases
can coexist in the same GitHub release list.

Run publication checks against a clean checkout with the configured origin.
Publishing is a separate operation from preparing or verifying the worktree.
