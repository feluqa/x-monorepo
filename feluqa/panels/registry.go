// Package panels composes the starter's Feluqa panels.
package panels

import (
	"feluqa.com/panel"
	"feluqa.com/panel/dsl/wire"
	"feluqa.com/panel/page"
)

// Registry returns a panel with one public, read-only demonstration page.
func Registry() []*panel.Panel {
	dashboard := &page.Page{
		Path:   "dashboard",
		Title:  "Dashboard",
		Public: true,
		View: func(builder *page.PageBuilder, _ *page.PageCtx) (wire.Node, error) {
			return builder.DisplayText("Your Feluqa panel is running."), nil
		},
	}
	return []*panel.Panel{{
		ID: "panel", Prefix: "/panel", Brand: "Feluqa", Home: "dashboard",
		Pages: []*page.Page{dashboard},
	}}
}
