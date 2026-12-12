// Package commands contains the application's console commands.
package commands

import (
	"context"

	"feluqa.com"
	"feluqa.com/console"
)

func All() []feluqa.Command { return []feluqa.Command{Hello{}} }

type Hello struct{}

func (Hello) Name() string        { return "hello" }
func (Hello) Description() string { return "Print a welcome message." }

func (Hello) Run(_ context.Context, output *console.Console) error {
	output.Line("Hello from Feluqa.")
	return nil
}
