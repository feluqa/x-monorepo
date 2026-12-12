package feature

import (
	"testing"

	"app/routes"
	"feluqa.com"
	"go.laravel.com/laraveltest"
)

func TestWelcomeAPI(t *testing.T) {
	client := laraveltest.New(t, feluqa.Options{Routes: feluqa.Routes{API: routes.API}})
	client.Get("/api/welcome").AssertOK().AssertSee("Welcome to Feluqa")
}
