// Package resources provides the application's embedded site pages.
package resources

import (
	"embed"
	"io/fs"
)

//go:embed pages
var embedded embed.FS

// Pages contains the HTML files served by the Feluqa site package.
var Pages = pageFS()

func pageFS() fs.FS {
	pages, err := fs.Sub(embedded, "pages")
	if err != nil {
		panic(err)
	}
	return pages
}
