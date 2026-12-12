package commands

import (
	"context"
	"flag"
	"fmt"
	"path/filepath"

	"feluqa.com/console"
	"feluqa.com/framework-cli/commands/architecture"
)

type architectureScan struct{ root, format string }

func (architectureScan) Name() string { return "architecture:scan" }
func (architectureScan) Description() string {
	return "Scan package coupling, module use, and exported API candidates."
}
func (cmd *architectureScan) Flags(flags *flag.FlagSet) {
	flags.StringVar(&cmd.root, "root", ".", "module root to scan")
	flags.StringVar(&cmd.format, "format", "text", "output format: text or json")
}
func (cmd *architectureScan) Run(ctx context.Context, out *console.Console) error {
	absolute, err := filepath.Abs(cmd.root)
	if err != nil {
		return err
	}
	report, err := architecture.Scan(ctx, absolute)
	if err != nil {
		return err
	}
	switch cmd.format {
	case "text":
		return architecture.WriteText(out.Stdout(), report)
	case "json":
		return architecture.WriteJSON(out.Stdout(), report)
	default:
		return fmt.Errorf("unknown output format %q (expected text or json)", cmd.format)
	}
}
