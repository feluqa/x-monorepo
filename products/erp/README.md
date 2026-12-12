# Feluqa ERP

Feluqa ERP is the business application built on the Feluqa framework. CRM
lives in `modules/crm`. The first available workflow is a quote with account
selection, business customer details, and repeatable line items.

Hosts provide a SQLite connection through `quotes.NewStore`, run
`Store.Migrate`, and supply the authenticated actor and tenant to
`erp.Plugin(store, actorFor)` when registering the panel plugin. The
`/quotes/new` page URL is relative to that panel. The host owns account
provisioning and must scope the actor resolver to the current tenant. An agent
needs explicit write approval from that resolver.

`Store.Save` is the application operation. It creates or updates a quote,
checks account and line ownership, and writes audit and outbox records in
one transaction. HTTP and an enabled panel MCP surface use the same input
and operation. The host's delivery process can publish committed events from
the outbox. The SQLite workflow test covers ownership, rollback, replay, and
idempotency conflicts.

The quote page requires the framework APIs from the actualization release.
Use the corresponding framework release when building the product as an
independent module.
