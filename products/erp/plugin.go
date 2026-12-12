package erp

import (
	"feluqa.com/erp/quotes"
	"feluqa.com/panel"
	"feluqa.com/panel/page"
	"feluqa.com/panel/request"
)

type productPlugin struct{ quotePage *page.Page }

// Plugin registers the ERP quote workflow on a host panel. The host owns the
// SQLite connection, migrations, and trusted actor resolver.
func Plugin(store *quotes.Store, actorFor func(*request.Ctx) quotes.Actor) panel.Plugin {
	if store == nil || actorFor == nil {
		panic("erp: quote storage and actor resolution are required")
	}
	return productPlugin{quotePage: store.Page(actorFor)}
}

func (productPlugin) ID() string { return "erp" }
func (p productPlugin) Register(host *panel.Panel) {
	host.Pages = append(host.Pages, p.quotePage)
}
func (productPlugin) Boot(*panel.Panel) {}
