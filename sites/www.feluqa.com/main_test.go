package main

import (
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"
)

func TestCatalogAndVersionedDocs(t *testing.T) {
	var manifest catalog
	manifest.Feluqa.Version = "0.4.0"
	manifest.Packages = []entry{{ID: "forms", Name: "Forms", Status: "beta"}}
	h := newHandler(manifest, fstest.MapFS{
		"v0.4.0/README.md":                  {Data: []byte("# User guide")},
		"v0.4.0/packages/forms.md":          {Data: []byte("# Form fields\n<script>alert(1)</script>")},
		"schema/feluqa-package.schema.json": {Data: []byte(`{"type":"object"}`)},
	})
	for _, check := range []struct {
		path, text string
		status     int
	}{
		{"/", ">Forms</a>", 200},
		{"/forms/docs", "Form fields", 200},
		{"/docs/v0.4.0/", "User guide", 200},
		{"/docs/v0.3.0/", "404", 404},
		{"/forms?go-get=1", "feluqa.com git https://github.com/feluqa/x-monorepo src/framework", 200},
		{"/cli/commands?go-get=1", "feluqa.com/cli git https://github.com/feluqa/x-monorepo products/cli/main", 200},
		{"/framework-cli?go-get=1", "feluqa.com/framework-cli git https://github.com/feluqa/x-monorepo products/cli/dev", 200},
		{"/website?go-get=1", "feluqa.com/website git https://github.com/feluqa/x-monorepo sites/www.feluqa.com", 200},
		{"/schema/package.json", `{"type":"object"}`, 200},
	} {
		w := httptest.NewRecorder()
		h.ServeHTTP(w, httptest.NewRequest("GET", check.path, nil))
		if w.Code != check.status || !strings.Contains(w.Body.String(), check.text) || strings.Contains(w.Body.String(), "<script>") {
			t.Errorf("%s: %d %s", check.path, w.Code, w.Body.String())
		}
	}
}
