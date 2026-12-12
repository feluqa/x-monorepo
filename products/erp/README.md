<p align="center">
  <a href="https://feluqa.com/"><img src="https://raw.githubusercontent.com/feluqa/.github/main/assets/brand/logos/wordmark-color.png" alt="Feluqa" width="420"></a>
</p>

# Feluqa ERP

**Feluqa ERP is a self-hostable platform for business workflows with CRM built
on the Feluqa framework.**

The first implemented workflow creates and edits customer quotes with account
selection, business customer details, and repeatable line items.

[ERP documentation](https://feluqa.com/erp/docs) | [Feluqa Framework](https://github.com/feluqa/framework)

## Integrate the quote workflow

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

Run `go test ./...` to verify the package against the framework version
declared in [`go.mod`](go.mod).

## Contributing

Read the [contributor guides](https://github.com/feluqa/docs/tree/main/contributing).

## Need help?

[Report a bug or request a feature](https://github.com/feluqa/erp/issues/new).

## License

[Eclipse Public License 2.0](LICENSE).
