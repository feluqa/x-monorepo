// Package bootstrap registers the application's console commands.
package bootstrap

import (
	"feluqa.com"
	"feluqa.com/cli/commands"
)

func Options() feluqa.Options {
	return feluqa.Options{Commands: commands.All()}
}
