---
title: "CLI"
description: "Use the CLI starter when the application needs scheduled work, automation,"
---
Use the CLI starter when the application needs scheduled work, automation,
maintenance commands, or a console interface without the web panel:

```sh
feluqa new data-sync --cli
cd data-sync
go mod tidy
go run . list
```

The generated app uses `feluqa.Run`, `feluqa.Options`, `feluqa.Command`, and
`feluqa.com/console`. Laravel Go provides the parser and host runtime beneath
the Feluqa API.

Add a command in `commands/`:

```go
package commands

import (
    "context"
    "feluqa.com/console"
)

type Sync struct{}

func (Sync) Name() string        { return "data:sync" }
func (Sync) Description() string { return "Synchronize application data." }
func (Sync) Run(ctx context.Context, out *console.Console) error {
    out.Info("Synchronizing data")
    return nil
}
```

Register it in `commands.All()` and include the returned commands in
`feluqa.Options.Commands` from `bootstrap.Options()`. Run it with
`go run . data:sync`.
