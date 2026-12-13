// Command app starts a Feluqa application.
package main

import (
	"app/bootstrap"
	"feluqa.com"
)

func main() {
	feluqa.Run(bootstrap.Options())
}
