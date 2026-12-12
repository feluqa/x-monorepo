// Package bootstrap registers the application's console commands.
package bootstrap

import (
	"app/commands"
	"feluqa.com"
)

func Options() feluqa.Options {
	return feluqa.Options{Commands: commands.All()}
}
