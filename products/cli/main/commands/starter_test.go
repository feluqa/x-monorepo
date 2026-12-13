package commands

import (
	"archive/zip"
	"bytes"
	"os"
	"path/filepath"
	"testing"
)

func TestExtractStarterVariants(t *testing.T) {
	var data bytes.Buffer
	writer := zip.NewWriter(&data)
	files := map[string]string{
		"starter/web-app/go.mod":                     "module app\n",
		"starter/web-app/resources/pages/index.html": "web",
		"starter/cli-app/go.mod":                     "module app\n",
		"starter/cli-app/commands/hello.go":          "package commands",
		"starter/html-app/package.json":              "{}",
		"starter/html-app/index.html":                "html",
	}
	for name, contents := range files {
		entry, err := writer.Create(name)
		if err != nil {
			t.Fatal(err)
		}
		if _, err := entry.Write([]byte(contents)); err != nil {
			t.Fatal(err)
		}
	}
	if err := writer.Close(); err != nil {
		t.Fatal(err)
	}
	archive, err := zip.NewReader(bytes.NewReader(data.Bytes()), int64(data.Len()))
	if err != nil {
		t.Fatal(err)
	}
	for _, example := range []struct{ kind, include, exclude string }{
		{"web", "resources/pages/index.html", "commands/hello.go"},
		{"cli", "commands/hello.go", "resources"},
		{"html", "package.json", "go.mod"},
	} {
		t.Run(example.kind, func(t *testing.T) {
			root := t.TempDir()
			if err := extract(root, example.kind, archive); err != nil {
				t.Fatal(err)
			}
			if _, err := os.Stat(filepath.Join(root, example.include)); err != nil {
				t.Fatal(err)
			}
			if _, err := os.Lstat(filepath.Join(root, example.exclude)); !os.IsNotExist(err) {
				t.Fatalf("unexpected path %q: %v", example.exclude, err)
			}
		})
	}
}
