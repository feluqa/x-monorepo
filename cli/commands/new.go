package commands

import (
	"context"
	"flag"

	"feluqa.com"
	"feluqa.com/console"
)

func All() []feluqa.Command { return []feluqa.Command{&New{}} }

// New downloads a web or CLI starter from a Feluqa release.
type New struct {
	web bool
	cli bool
}

func (*New) Name() string        { return "new" }
func (*New) Description() string { return "Create a standalone Feluqa web or console application." }

func (*New) Arguments() []feluqa.Argument {
	return []feluqa.Argument{{Name: "NAME", Description: "New project directory", Required: true}}
}

func (c *New) Flags(flags *flag.FlagSet) {
	flags.BoolVar(&c.web, "web", false, "Create a web application (default)")
	flags.BoolVar(&c.cli, "cli", false, "Create a console application")
}

func (c *New) Run(ctx context.Context, output *console.Console) error {
	if c.web && c.cli {
		return console.Usagef("choose either --web or --cli")
	}
	kind := "web"
	if c.cli {
		kind = "cli"
	}
	return create(ctx, output.Args[0], kind, output.Stdout())
}
