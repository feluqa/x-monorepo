// Package routes registers application HTTP endpoints.
package routes

import (
	"app/handlers/welcome"
	"go.laravel.com/config"
	"go.laravel.com/routing"
)

// API registers the starter's stateless API routes.
func API(router *routing.Router, _ *config.Config) {
	router.Get("/welcome", welcome.Show)
}
