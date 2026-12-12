package panel_test

import (
	"net/http"
	"strings"
	"testing"

	"feluqa.com/panel"
	nodeview "feluqa.com/panel/dsl/node"
	"feluqa.com/panel/dsl/wire"
	"feluqa.com/panel/page"
	"feluqa.com/panel/request"
	"feluqa.com/testkit"
	"go.laravel.com/web"
)

func TestPageComponentMethods(t *testing.T) {
	type arguments struct {
		Count int `json:"count"`
	}
	prefix := []string{"form", "edit"}
	var writes int
	testPage := &page.Page{
		Path: "docs/{id}", Title: "Document",
		Authorize:  func(ctx *page.PageCtx) bool { return ctx.Params["id"] != "denied" },
		Middleware: []web.Middleware{componentHeader{}},
		View: func(s *page.PageBuilder, ctx *page.PageCtx) (wire.Node, error) {
			write := nodeview.WriteMethod(func(_ *request.Ctx, a arguments) (int, map[string]any, error) {
				writes++
				return a.Count, map[string]any{"title": "updated"}, nil
			})
			return s.Form("edit",
				s.Text("title").Method("inspect", nodeview.ReadMethod(func(_ *request.Ctx, a arguments) (string, error) {
					return ctx.Params["id"] + ":" + ctx.Request.URL.Query().Get("view"), nil
				})).Method("fill", write),
				s.Text("locked").Disabled().Method("fill", write),
				s.Text("hidden").When(false).Method("fill", write),
			), nil
		},
	}
	client := install(t, &panel.Panel{Prefix: "/panel", AllowGuests: true, Pages: []*page.Page{testPage}})
	visit := testkit.New(t, client.Client, "/panel").Page("docs/42?view=short").AssertOK()
	if !strings.Contains(visit.Response().Body, `"methods":{"fill":"write","inspect":"read"}`) ||
		!strings.Contains(visit.Response().Body, `"methodsURL":"/panel/docs/42?view=short"`) {
		t.Fatalf("missing method declaration or query in page URL: %s", visit.Response().Body)
	}
	for _, check := range []struct {
		field, method string
		args          testkit.Bag
		status        int
		response      string
	}{
		{"title", "inspect", nil, 200, `"result":"42:short"`},
		{"title", "fill", testkit.Bag{"count": 3}, 200, `"state":{"title":"updated"}`},
		{"title", "fill", testkit.Bag{"count": "bad"}, 422, ""},
		{"title", "fill", testkit.Bag{"count": 1, "extra": 1}, 422, ""},
		{"title", "unknown", nil, 404, ""},
		{"locked", "fill", nil, 403, ""},
		{"hidden", "fill", nil, 404, ""},
	} {
		address := append(append([]string{}, prefix...), check.field)
		response := visit.CallComponent(address, check.method, check.args)
		if response.Status != check.status || !strings.Contains(response.Body, check.response) ||
			response.Header.Get("X-Component-Page") != "yes" {
			t.Errorf("%s/%s: %d %s", check.field, check.method, response.Status, response.Body)
		}
	}
	if writes != 1 {
		t.Fatalf("writes = %d", writes)
	}
	body := map[string]any{"component": []string{"form", "edit", "title"}, "method": "fill", "arguments": map[string]any{}}
	client.PostJSON("/panel/docs/denied", body).AssertStatus(http.StatusForbidden)
	client.WithHeader("X-Inertia", "true").PostJSON("/panel/docs/42", body).AssertStatus(http.StatusBadRequest)
	client.PostJSON("/panel/docs/42/select-options/title", body).AssertStatus(http.StatusNotFound)
	client.PostBody("/panel/docs/42", "text/plain", []byte("{}")).AssertStatus(http.StatusUnsupportedMediaType)
}

type componentHeader struct{}

func (componentHeader) Handle(r *web.Request, next web.Next) *web.Response {
	return next(r).WithHeader("X-Component-Page", "yes")
}
