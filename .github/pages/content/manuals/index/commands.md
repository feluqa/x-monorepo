---
title: "Commands"
description: "Commands implement `feluqa.Command` and use `feluqa.com/console` for output,"
---
Commands implement `feluqa.Command` and use `feluqa.com/console` for output,
prompts, progress, and exit status. Register them in `bootstrap.Options()`.

```go
package commands

import (
    "context"
    "feluqa.com/console"
)

type Status struct{}

func (Status) Name() string        { return "app:status" }
func (Status) Description() string { return "Show application status." }
func (Status) Run(_ context.Context, out *console.Console) error {
    out.Success("Application is ready.")
    return nil
}
```

Register the command with the host:

```go
Commands: []feluqa.Command{commands.Status{}},
```

Run it from the application root with `go run . app:status`. Laravel Go
provides command parsing and the runtime lifecycle behind the Feluqa API.
