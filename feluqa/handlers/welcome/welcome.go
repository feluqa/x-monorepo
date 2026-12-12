// Package welcome handles the starter's welcome endpoint.
package welcome

import "go.laravel.com/web"

// Show returns an example stateless API response.
func Show(_ *web.Request) *web.Response {
	return web.JSON(map[string]string{"message": "Welcome to Feluqa"})
}
