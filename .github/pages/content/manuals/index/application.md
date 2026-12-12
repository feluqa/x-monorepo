---
title: "Application"
description: "The starter keeps application ownership visible in the module named `app`:"
---
The starter keeps application ownership visible in the module named `app`:

| Directory | Owns |
| --- | --- |
| `bootstrap/` | `feluqa.Options` and host registrations |
| `commands/` | Application console commands |
| `config/` | Application settings read at startup |
| `database/migrations/` | Application-owned migrations |
| `handlers/`, `routes/` | HTTP request behavior and routes |
| `panels/` | Panel and page definitions |
| `resources/` | HTML pages and frontend sources |

`main.go` starts Feluqa with `feluqa.Run(bootstrap.Options())`. The bootstrap
function returns `feluqa.Options`, registers packages through
`feluqa.Package`, and lists app commands as `feluqa.Command` values. Feluqa
installs its first-party providers. The starter selects SQLite through the
Laravel Go database driver package and supplies its own migration list.

Keep domain behavior with the feature that owns it. Add a separate package
when it has a clear responsibility, such as `models`, `policies`, `jobs`, or
`listeners`; do not create placeholder directories for unused features.

The demo panel is public and read-only. Configure Feluqa authentication and
permissions before adding private business pages or data.
