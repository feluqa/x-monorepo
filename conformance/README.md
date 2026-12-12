# Feluqa conformance

Shared cases under `cases/` specify how the Feluqa Go and React runtime resolve form conditions. Run `go test ./schemas -run TestConditionConformance` and `npm --prefix frontend run test:conformance` against the same fixtures. Go HTTP coverage for the quote flow lives in `internal/e2e/panel/quote_conformance_test.go` and uses the real panel routes and `testkit`.

The quote fixture checks an Inertia visit, JSON option lookup, conditional validation, protected input, an omitted field, nested input, typed delivery, and a notification.

## Request and state contract

- An Inertia page wraps Feluqa's `PanelPageProps` in `props`. `structure` contains `WireNode` values and `data` is keyed by form name. A node carries its kind, optional field or operation name, options, and metadata.
- A form submit carries its values directly. It returns an Inertia redirect and stores field errors or operation effects in the session. JSON actions carry `{payload: {form: ...}}` and return effects or a 422 with field-keyed arrays of messages. Components call the page URL via JSON POST. Send an address such as `["form", "quote", "account"]`, a method name such as `options`, and an `arguments` object. Repeater addresses include field names and omit row indexes. The server returns `result` and may return a `state` patch from a write method.
- Form values can contain nested arrays and objects. A repeater's data paths include the current row index. Row rendering keys stay consistent across inserts, removals, and reordering.
- Display conditions apply to the current scope. Nested fields read conditions relative to their repeater row. A leading slash selects a path from the root form. Missing values compare like null. Numbers and strings are compared by type, and arrays and objects compare recursively.
- `HiddenIf` and `DisabledIf` control rendering. `RequiredIf` also validates on the server. `OmitIf` removes values from validated input. `LockedUsing` replaces client values with data resolved by the server. Application rules still authorize the actor and record independently.
- Select responses are accepted only for the current lookup. Form writes run in order. A form data effect applies to the snapshot's current revision so a response cannot overwrite a newer input.
- Inertia's asset version and the Feluqa wire contract version are independent.

## Browser run

Install Playwright and its Chromium browser for the contributor environment. Set
`FELUQA_PLAYWRIGHT_MODULE` to its module entry if it lives outside the frontend
checkout, then run `node frontend/scripts/browser-conformance.mjs`. This builds
the real React runtime and intercepts JSON reads to control response timing.
The Go quote case separately verifies the real HTTP routes.

## Declaring component methods

Declare a custom field method with `field.Method("preview", node.ReadMethod(handler))`
or `node.WriteMethod(handler)`. Both handlers receive a request context and
typed JSON arguments. A write handler also returns an optional map of enclosing
form paths to update. Calls resolve the page, the form, and the field again on
every request. Writes are rejected on fields disabled by server configuration
or protected with `LockedUsing`. Business authorization still belongs in the
handler. The React `useComponentMethod(node)` hook uses the declared method mode
to queue writes with form submission and avoid applying stale patches.

Built-in methods are `options` for selects, relations and table filters,
`create` for creatable selects and relations, `ranges` for date ranges, and
`render` for live regions. Table filter addresses begin with `["table", tableName]`.
Inertia contract version 2 includes `methodsURL` and `pagePath`.

## Ownership

The TypeScript types live in `frontend/src/runtime/contract.ts`. Authorization, ownership, and transactional persistence belong to the product operation. Test those behaviors through the product database separately from portable form and HTTP cases.
