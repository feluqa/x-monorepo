package main

import (
	"bytes"
	"encoding/json"
	"flag"
	"fmt"
	"html/template"
	"io/fs"
	"log"
	"net/http"
	"os"
	"path"
	"regexp"
	"slices"
	"strings"
	"time"

	"github.com/yuin/goldmark"
)

type entry struct {
	ID, Name, Description, Status string
	Type                          struct {
		Kind  string
		Layer *int
	}
}

type catalog struct {
	Feluqa   struct{ Version string }
	Packages []entry
}

func main() {
	addr := flag.String("listen", "127.0.0.1:8080", "HTTP listen address")
	release := flag.String("catalog", "", "generated Feluqa manifest.json")
	docsDir := flag.String("docs", "", "versioned docs directory")
	extra := flag.String("packages", "", "comma-separated paths to Feluqa package manifests")
	flag.Parse()
	if *release == "" || *docsDir == "" {
		log.Fatal("provide -catalog and -docs")
	}
	manifest, err := readCatalog(*release, *extra)
	if err != nil {
		log.Fatal(err)
	}
	docRoot, err := os.OpenRoot(*docsDir)
	if err != nil {
		log.Fatal(err)
	}
	defer docRoot.Close()
	server := &http.Server{
		Addr: *addr, Handler: newHandler(manifest, docRoot.FS()),
		ReadHeaderTimeout: 5 * time.Second, WriteTimeout: 15 * time.Second,
	}
	log.Fatal(server.ListenAndServe())
}

func readCatalog(filename, extras string) (catalog, error) {
	var result catalog
	if err := readJSONFile(filename, &result); err != nil {
		return result, err
	}
	for _, file := range strings.Split(extras, ",") {
		if file == "" {
			continue
		}
		var packageFile struct {
			Description string
			Feluqa      entry
		}
		if err := readJSONFile(file, &packageFile); err != nil {
			return result, err
		}
		if packageFile.Feluqa.Description == "" {
			packageFile.Feluqa.Description = packageFile.Description
		}
		result.Packages = append(result.Packages, packageFile.Feluqa)
	}
	seen := make(map[string]bool, len(result.Packages))
	for _, item := range result.Packages {
		if !fs.ValidPath(item.ID) || item.ID == "." || item.Name == "" || seen[item.ID] {
			return result, fmt.Errorf("invalid or duplicate catalog entry %q", item.ID)
		}
		seen[item.ID] = true
	}
	slices.SortFunc(result.Packages, func(a, b entry) int { return strings.Compare(a.Name, b.Name) })
	return result, nil
}

func readJSONFile(name string, value any) error {
	body, err := os.ReadFile(name)
	if err != nil {
		return err
	}
	return json.Unmarshal(body, value)
}

var versionPath = regexp.MustCompile(`^v[0-9]+\.[0-9]+\.[0-9]+$`)

var layout = template.Must(template.New("layout").Parse(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>{{.Title}} - Feluqa</title></head>
<body><header><a href="/">Feluqa</a> <a href="/docs">Documentation</a></header>
<main><h1>{{.Title}}</h1>
{{if .Packages}}<ul>{{range .Packages}}<li><a href="/{{.ID}}/docs">{{.Name}}</a> — {{.Description}} ({{.Status}})</li>{{end}}</ul>{{end}}
{{if .Package}}<p>{{.Package.Description}}</p><p>Status: {{.Package.Status}}{{if .Package.Type.Layer}} · Layer {{.Package.Type.Layer}}{{end}}</p>{{end}}
{{.Content}}{{if .DocsLink}}<p><a href="{{.DocsLink}}">Framework documentation</a></p>{{end}}
</main></body></html>`))

type view struct {
	Title    string
	Packages []entry
	Package  *entry
	Content  template.HTML
	DocsLink string
}

func newHandler(manifest catalog, docs fs.FS) http.Handler {
	v := "v" + strings.TrimPrefix(manifest.Feluqa.Version, "v")
	packages := make(map[string]*entry, len(manifest.Packages))
	for i := range manifest.Packages {
		item := &manifest.Packages[i]
		packages[item.ID] = item
	}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /schema/package.json", func(w http.ResponseWriter, r *http.Request) {
		http.ServeFileFS(w, r, docs, "schema/feluqa-package.schema.json")
	})
	mux.HandleFunc("GET /", func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Query().Get("go-get") == "1" {
			serveImport(w, strings.Trim(r.URL.Path, "/"))
			return
		}
		current := strings.Trim(r.URL.Path, "/")
		switch {
		case current == "":
			render(w, view{Title: "Feluqa packages", Packages: manifest.Packages})
		case current == "docs":
			if !versionPath.MatchString(v) {
				http.NotFound(w, r)
				return
			}
			http.Redirect(w, r, "/docs/"+v+"/", http.StatusTemporaryRedirect)
		case strings.HasPrefix(current, "docs/"):
			version, file, _ := strings.Cut(strings.TrimPrefix(current, "docs/"), "/")
			if !versionPath.MatchString(version) {
				http.NotFound(w, r)
				return
			}
			if file == "" {
				file = "README.md"
			}
			if !fs.ValidPath(file) || path.Ext(file) != ".md" {
				http.NotFound(w, r)
				return
			}
			body, ok := markdown(docs, version+"/"+file)
			if !ok {
				http.NotFound(w, r)
				return
			}
			render(w, view{Title: "Documentation " + version, Content: body})
		case strings.HasSuffix(current, "/docs"):
			item := packages[strings.TrimSuffix(current, "/docs")]
			if item == nil {
				http.NotFound(w, r)
				return
			}
			body, found := markdown(docs, v+"/packages/"+item.ID+".md")
			data := view{Title: item.Name, Package: item, Content: body}
			if !found {
				data.DocsLink = "/docs/" + v + "/"
			}
			render(w, data)
		default:
			http.NotFound(w, r)
		}
	})
	return mux
}

func markdown(docs fs.FS, file string) (template.HTML, bool) {
	input, err := fs.ReadFile(docs, file)
	if err != nil {
		return "", false
	}
	var out bytes.Buffer
	if err := goldmark.Convert(input, &out); err != nil {
		return "", false
	}
	// Goldmark's default renderer escapes raw HTML and disallows unsafe links.
	return template.HTML(out.String()), true
}

func render(w http.ResponseWriter, data view) {
	var out bytes.Buffer
	if err := layout.Execute(&out, data); err != nil {
		http.Error(w, "Unable to render page.", 500)
		return
	}
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	_, _ = out.WriteTo(w)
}

var vanity = template.Must(template.New("vanity").Parse(`<!doctype html>
<html><head><meta name="go-import" content="{{.Prefix}} git https://github.com/feluqa/x-monorepo {{.Directory}}"></head><body></body></html>`))

func serveImport(w http.ResponseWriter, route string) {
	prefix, directory := "feluqa.com", "src/framework"
	first, _, _ := strings.Cut(route, "/")
	switch first {
	case "cli":
		prefix, directory = prefix+"/"+first, "products/cli/main"
	case "framework-cli":
		prefix, directory = prefix+"/"+first, "products/cli/dev"
	case "erp":
		prefix, directory = prefix+"/"+first, "products/erp"
	case "website":
		prefix, directory = prefix+"/"+first, "sites/www.feluqa.com"
	case "extension-demo":
		prefix, directory = prefix+"/"+first, "examples/extension-demo"
	}
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	_ = vanity.Execute(w, struct{ Prefix, Directory string }{prefix, directory})
}
