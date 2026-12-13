package commands

import (
	"context"
	"flag"

	"feluqa.com"
	"feluqa.com/console"
)

func All() []feluqa.Command { return []feluqa.Command{&New{}} }

// New downloads a web, HTML, or CLI starter from a Feluqa release.
type New struct {
	web  bool
	cli  bool
	html bool
}

func (*New) Name() string        { return "new" }
func (*New) Description() string { return "Create a Feluqa web, HTML, or console application." }

func (*New) Arguments() []feluqa.Argument {
	return []feluqa.Argument{{Name: "NAME", Description: "New project directory", Required: true}}
}

func (c *New) Flags(flags *flag.FlagSet) {
	flags.BoolVar(&c.web, "web", false, "Create a web application (default)")
	flags.BoolVar(&c.cli, "cli", false, "Create a console application")
	flags.BoolVar(&c.html, "html", false, "Create a standalone HTML application")
}

func (c *New) Run(ctx context.Context, output *console.Console) error {
	selected := 0
	for _, enabled := range []bool{c.web, c.cli, c.html} {
		if enabled {
			selected++
		}
	}
	if selected > 1 {
		return console.Usagef("choose only one of --web, --html, or --cli")
	}
	kind := "web"
	if c.cli {
		kind = "cli"
	} else if c.html {
		kind = "html"
	}
	return create(ctx, output.Args[0], kind, output.Stdout())
}
