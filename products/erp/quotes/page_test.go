package quotes

import (
	"testing"

	"feluqa.com/panel/dsl/wire"
	"feluqa.com/panel/page"
	"feluqa.com/panel/request"
)

func TestQuotePageBuildsTypedForm(t *testing.T) {
	store := &Store{}
	p := store.Page(func(*request.Ctx) Actor { return Actor{Tenant: "tenant", ID: "user", CanWrite: true} })
	ctx := request.NewCtx(t.Context())
	if !p.Authorize(&page.PageCtx{Ctx: ctx}) {
		t.Fatal("actor denied")
	}
	node, err := p.View(page.NewPageBuilder(ctx), &page.PageCtx{Ctx: ctx})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := wire.Materialize(ctx, node); err != nil {
		t.Fatal(err)
	}
}
