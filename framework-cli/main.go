package main

import (
	"os"

	"feluqa.com"
	"feluqa.com/framework-cli/bootstrap"
)

func main() {
	if len(os.Args) == 1 {
		os.Args = append(os.Args, "list")
	}
	feluqa.Run(bootstrap.Options())
}
