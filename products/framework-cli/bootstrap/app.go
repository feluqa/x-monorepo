// Package bootstrap registers the application's console commands.
package bootstrap

import (
	"feluqa.com"
	"feluqa.com/framework-cli/commands"
)

func Options() feluqa.Options {
	return feluqa.Options{Commands: commands.All()}
}
