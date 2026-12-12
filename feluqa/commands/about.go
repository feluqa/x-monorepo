// Package commands contains the application's console commands.
package commands

import (
	"context"

	"feluqa.com/console"
)

// About prints the starter's entry points.
type About struct{}

func (About) Name() string        { return "app:about" }
func (About) Description() string { return "List the application entry points" }

func (About) Run(_ context.Context, output *console.Console) error {
	output.Line("Site: /")
	output.Line("Panel: /panel")
	output.Line("API: /api/welcome")
	output.Line("Health: /up")
	return nil
}
