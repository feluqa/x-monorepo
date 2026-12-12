// Package bootstrap assembles the application's Laravel options.
package bootstrap

import (
	"app/commands"
	"app/database/migrations"
	"app/panels"
	"app/resources"
	"app/routes"

	"feluqa.com"
	"feluqa.com/panel"
	"feluqa.com/site"
	"go.laravel.com/db"
	"go.laravel.com/db/sqlite"
)

// Options registers resources, routes, drivers, and lifecycle contributions.
func Options() feluqa.Options {
	return feluqa.Options{
		Drivers:    []db.Driver{sqlite.Driver},
		Packages:   []feluqa.Package{site.New(resources.Pages), panel.New(panels.Registry()...)},
		Routes:     feluqa.Routes{API: routes.API, Health: "/up"},
		Migrations: migrations.All,
		Commands:   []feluqa.Command{commands.About{}},
	}
}
