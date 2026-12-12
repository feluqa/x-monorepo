package main

import (
	"os"

	"app/bootstrap"
	"feluqa.com"
)

func main() {
	if len(os.Args) == 1 {
		os.Args = append(os.Args, "list")
	}
	feluqa.Run(bootstrap.Options())
}
