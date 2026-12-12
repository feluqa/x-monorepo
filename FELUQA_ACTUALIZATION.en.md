# Feluqa Actualization

This work plan turns the comparison with Filament for Laravel Go into concrete Feluqa changes. Its goal is to make Feluqa's Go framework and React frontend behave as one verifiable system, then exercise that system in products with independent release cycles.

## Direction and reasons

| Decision | Why |
| --- | --- |
| Keep the framework Go-first | Feluqa already has a Go application model, packages, and host integrations. One implementation concentrates ownership of authorization, validation, and persistence. |
| Keep Go and React framework sources in one repository | A field or action can change its Go definition, payload, React renderer, and verification in a single pull request. |
| Publish a separate npm artifact | Host applications can consume versioned frontend assets through npm. The package can have its own release version and explicit compatibility with the Go module. |
| Give products their own repositories | ERP and the website own business behavior, deployment, and release timing. A tagged framework gives their maintainers a reproducible dependency. |
| Adopt Filament's verification approach | HTTP fixtures turn expectations into executable examples that exercise real routes, serialization, and visible results. Behavioral tests in one language are valuable on their own. |
| Keep UI state and business authority separate | A browser can propose form values and trigger an operation. The server resolves the authenticated actor, tenant, accessible records, allowed fields, and permitted operation. The same rules can serve MCP and future API entry points. |
| Add Rust for a measured backend need | Profile a narrow component first. A typed input and output boundary makes its correctness and performance comparable and keeps the Go application model coherent. |

## Evidence and limits

The comparison used local Filament revision `d05bafa` under `/home/yassine/Projects/Go/filament` and Feluqa revision `9e62f36` under `framework/`, with the local Feluqa working tree visible. It followed the main paths through Go schemas, React, Inertia, JSON component calls, persistence, conformance, and frontend packaging. This is a static comparison. The proposed work includes runtime checks to confirm the findings.

Filament's [conceptual specification](https://github.com/filamentphp/filament/blob/5.x/specification/README.md) documents expected capabilities. Its [conformance guide](https://github.com/filamentphp/filament/blob/5.x/conformance/README.md) documents the implemented shared HTTP protocol. The local snapshot has 89 scenario JSON files. Those cases cover the protocol in that snapshot. Native persistence tests cover database behavior separately.

Feluqa's [vision](docs/prologue/vision.en.md), [framework roadmap](docs/contributing/framework-roadmap.en.md), and [package manifest guide](docs/contributing/package-manifests.en.md) own their respective subjects. This plan applies them to the framework comparison, delivery, and release work.

## How the implementations compare

| Area | Filament for Laravel Go | Feluqa | Decision and reason |
| --- | --- | --- | --- |
| HTTP and Inertia | Laravel Go Inertia renders pages with `panel` and `page` props. Components make separate JSON POSTs addressed by absolute key and method. | Laravel Go Inertia renders `structure`, `data`, and `feluqa` alongside page metadata. Forms submit through Inertia redirects and session effects. Actions, fields, and tables have JSON endpoints. | Keep Feluqa's adapter and make its response contracts explicit. Existing partial interactions can evolve over JSON without redesigning navigation. |
| Schema and components | `Component`, `Renderer`, and `MethodComponent` separate static rendering, dynamic rendering, and component calls. The server resolves a keyed tree. | `panel/page`, `panel/dsl/*`, `schemas`, `forms`, and `tables` already own composition and their respective behaviors. React dispatches on the wire kind. | Improve the existing boundaries with stable component identities, explicit capabilities, and definition checks. |
| Form state | Separates browser state, server-filled values, submitted values, and protected values. Supports nested paths, read and write methods, and ordered update hooks. | Has typed decoding, rule walking, field option lookups, repeaters, and form/action submission. The React form path uses Inertia's `useForm` and a separate JSON action call. | Adopt the state lifecycle and ordering guarantees where needed. Preserve typed decoding and action outcomes. |
| Conditional behavior | Go and TypeScript evaluate shared expressions. Conditional trees and protected values are exercised through HTTP fixtures. | Go exposes `schemas.Cond` and serializes `hiddenIf`, `disabledIf`, and `requiredIf`. The React renderer inspected reads static `disabled` and `required`; the review found no consumer of those conditional keys in the inspected runtime. | Confirm with a browser case and a submission case. Add an evaluator on both sides for supported operators and define what each condition means for display, validation, and accepted input. |
| Persistence | Laravel model persistence supports operation authorization, owned relations, transactions, and after-commit callbacks. | Forms validate and decode input before invoking application handlers. Panel submission already provides a shared path for HTTP and MCP. The framework also has its own data and table abstractions. | Reuse the behavioral test cases for ownership and rollback. Keep product transaction and audit policies in the operation layer shared by callers. |
| Frontend delivery | Private source package `@filament-hq/ui` and a private Vite plugin that copies source into the app's `node_modules` and checks dependencies. | Publishable `@feluqa/frontend`, declared extension sources, a contract version check, renderer coverage, and packaging smoke checks. | Continue the npm artifact and manifest model. Validate the packed artifact from a clean host so a local checkout cannot hide missing files. |
| Scope | Inspected Go code covers panel pages, schema composition, forms, and selected components such as text, select, text input, section, and repeater. | Panel assembly, tables, actions, auth, permissions, notifications, media, widgets, testkit, and MCP already exist. | Use Filament to deepen schema and form behavior. Feluqa's existing packages supply the application features needed for the first product slice. |

Inertia's asset version and Feluqa's payload contract version serve different purposes. An asset version tells Inertia when the browser should reload assets. The Feluqa contract version tells a host whether its payloads fit the installed runtime. A contract test should verify the actual envelope and payload, in addition to the declared version.

## SWOT

| | Feluqa | Filament for Laravel Go |
| --- | --- | --- |
| Strengths | Broad application surface, typed builders and decoding, existing host packages, a publishable frontend, `testkit`, and a shared HTTP/MCP form submission path. | Clear dynamic schema model, keyed nested state, ordered form updates, typed component methods, explicit relation ownership and transaction tests, plus shared HTTP conformance and browser tests. |
| Weaknesses | Broad wire options and metadata weaken schema guarantees. The observed renderer coverage and build checks cannot prove conditional behavior or stale response handling. Some flows cross both Inertia and JSON without a single contract description. | Experimental module and private UI source. The inspected implementation centers on foundational schema and form behavior. The host configures panel access middleware. |
| Opportunities | Verify the contracts already in use and make their behavior reusable in ERP, Studio, Database, and MCP. Use one real product workflow to drive framework improvements. | Extend the component catalog and use shared fixtures to keep backend implementations compatible with the shared frontend. |
| Threats | Product growth can expose implicit rules and cause drift across UI, API, and MCP. Maintaining two schema runtimes would duplicate validation and authorization work. Premature repository splits would put coordinated changes across releases. | API and protocol changes can break early adopters. Multi-language parity adds coordination cost, and tight coupling to Laravel and the shared UI raises integration cost for other ecosystems. |

## What to reuse and why

| Filament source | Reuse | Feluqa destination and reason |
| --- | --- | --- |
| `conformance/README.md`, `conformance/cases/`, `laravel-go/filament/conformance_test.go` | Adapt the case format and runner. Rewrite expected payloads and routes for Feluqa. | `framework/conformance/` and a test runner using `testkit`. One route-level case can verify the expected response and validate it against the frontend contract. |
| `ui/core/contract.ts`, `conformance/contract-schema.mjs` | Adapt the contract generation and stale-file check. | Put canonical TypeScript types near `frontend/src/runtime`, with generated schema available to conformance tests. Begin with page props, form payloads, errors, and effects. |
| `ui/core/object.ts` (`ownValue`) | Small dependency-free source candidate if a dictionary reader is needed. | Use for state and condition lookups so an inherited key is treated as absent. |
| `ui/react/replace-nodes.ts` (`replaceNodes`) | Adapt the keyed replacement algorithm and its tests when partial rendering is introduced. | Reconcile Feluqa `WireNode` subtrees using stable keys. Preserve identity for unchanged branches where practical. |
| `ui/react/form-updates.ts`, `schema-values.ts`, and associated tests | Adapt ordered requests and response merging. Keep the Feluqa wire format and effects. | Integrate with the existing React form runtime. Serialize state-changing requests per form, preserve newer edits, and distinguish a refused response from a network failure. |
| `expression.go`, `ui/core/expression.ts`, and expression fixtures | Adapt evaluator semantics and fixtures. | Extend `schemas.Cond` and its React counterpart. Verify absent values, null, false, zero, empty strings and lists, equality and comparison, and nested paths with the same inputs on both sides. |
| `form_state.go`, `form_values.go`, `tree.go`, `form_hooks.go`, `repeater.go` | Adopt the state model and protection rules as a reference. Evaluate copy-on-write snapshots when callback isolation warrants it. | Keep form state behavior in `forms` and request integration in panel delivery. Recompute protected values from authorized server state. Give repeater items stable keys so reorder, insert, and removal reconcile correctly. |
| `schema.go`, `panel.go`, `ui/react/call-method.ts` | Adopt declared read and write methods, typed arguments, request bounds, and controlled dispatch. | Start with an existing select endpoint or one custom field. Register only its supported calls, enforce its access rules, and keep component state out of query strings. |
| `checks.go` and the persistence tests | Port the checks and scenario intent. | Detect duplicate keys or ambiguous paths during registration. Verify create/edit ownership, transaction rollback, and after-commit behavior using Feluqa's data and application boundaries. |

The local Filament Go package declares Laravel Go `v0.2.0`; Feluqa declares `v0.3.0`. The Filament README describes an experimental API, and the UI manifest marks the package private. Keeping upstream as a reference avoids introducing a parallel page and form model. An isolated compatibility experiment could revisit direct imports if upstream offers a small standalone package or a compatible supported version. Record the source revision and retain the applicable MIT notices wherever source is copied or adapted.

## Repository and release map

```text
feluqa-home/
  framework/       feluqa/framework - Go module feluqa.com and @feluqa/frontend
  erp/             feluqa/erp - ERP product, including CRM
  www.feluqa.com/  proposed feluqa/website - website application for feluqa.com
  docs/            feluqa/docs - versioned documentation and guides
  feluqa/          feluqa/feluqa - starter templates for web and CLI apps
  cli/             feluqa/cli - developer CLI, including feluqa new
  framework-cli/   feluqa/framework-cli - contributor and release workflows
  extension-demo/  feluqa/extension-demo - ERP extension example
```

- **Framework.** Preserve the ownership of Go packages and their adjacent frontend sources declared in `frontend/sources.json`. Keep React runtime, npm packaging, Inertia payload definitions, and conformance in the same repository. A standalone frontend repository can be reconsidered if it acquires independent consumers and release ownership that justify separate coordination.
- **Products.** Keep CRM in ERP. Treat Database and Studio as product capabilities or modules while their ownership is shared. Give them separate repositories when they have independent users, deployment requirements, and release cycles. The starter scaffolds general Feluqa applications. The extension demo shows the ERP extension contract.
- **Website and docs.** The website deploys to `feluqa.com` and renders versioned docs from the docs repository. Give each package a catalog entry and a `/<package>/docs` route. Display status and version from package manifests and release data. Keep website deployment independent of library publication. The website is an app in ecosystem metadata.
- **Metadata and distribution.** Keep `package.json` as the ecosystem manifest even for Go and docs repositories. Use `feluqa.type.kind`, `target`, and `category` for classification. Reserve the npm top-level `type` for its Node meaning. Generate and validate the catalog through the SDK and contributor tooling.
- **CLI and DX isolation.** The app CLI scaffolds from tagged `feluqa/feluqa` releases. The contributor CLI owns build, conformance, package, and release workflows. Keep tool dependencies in its module. Verify the production host dependency graph excludes DX code and that production builds do not invoke local setup commands.
- **Module delivery.** Verify the vanity import mapping and fetch tagged dependencies from independent checkouts. Release tasks must succeed without a shared Go workspace, symlinks, vendored local replacements hidden from consumers, or the private reference application. Test using the same release inputs a host receives.
- **Release sequence.** Verify and tag the framework and package the matching npm artifact. Validate the starter using those published versions, then tag the starter and verify the CLI download against that tag. Publish docs and refresh the site catalog from release metadata. Deploy products on their own schedules.

## Implementation sequence

### 1. Capture the current contract

1. Write a short contract covering page props, component identity, field values, submission errors, action outcomes, and the distinction between Inertia visits and JSON calls. Locate the contract next to the code that consumes it.
2. Use the existing `testkit` to record an Inertia visit, a form submission, a field lookup, and an action outcome. Validate contract shape and response semantics.
3. Adapt Filament's fixture runner, using deterministic fixture data, fresh app state per scenario, and strict assertions where contract stability matters. Include one browser test for the current form flow.
4. Add the generation and drift check to the contributor workflow. The existing package smoke and renderer checks remain useful for separate build questions.

**Exit criteria.** Tests exercise real handlers and React. A missing entry, incorrect payload shape, or stale generated contract fails the appropriate check. Maintainers can tell from the fixture whether the response is an Inertia visit, a redirect, or JSON.

### 2. Build the first vertical slice

1. Define a quote form with customer type, a company field that becomes visible and required for business customers, and an account selector that depends on that type.
2. Apply the same condition table in Go and React. Keep the existing condition vocabulary initially. Define whether inapplicable values are dropped or retained for UI convenience, and what comes through the validated input.
3. Define the server source for locked values. Test an attempted browser change to one, including a stale value after changing the controlling field. Confirm that authorization derives from the actor and record context.
4. Type the select request and response, validate and bound search input, and preserve existing field lookup behavior. Make lookup results match the latest dependency value.
5. Check the flow with a browser test, an HTTP fixture, and the existing typed submission path. Assert that a changed condition updates the displayed fields and the server receives the expected typed data.

**Exit criteria.** A deliberately changed request cannot use UI state to change permissions or alter locked data. Go and React agree on condition semantics. Keyboard interaction, field errors, and focus after a rejected submit are covered on the example.

### 3. Make updates, methods, and repeaters reliable

1. Introduce stable keys for components that need updates. Document the distinction between a component key and a nested form state path. Validate duplicates and ambiguous paths before serving requests where possible.
2. Design one explicitly registered read call and one form-state write call using the existing delivery boundaries. Run component operations with the current actor and re-resolved page, form, and component.
3. Adapt `FormUpdates` behavior. Sequence writes and submit, apply keyed partial changes when needed, preserve edits newer than the last request, and ignore stale reads. Cancel pending browser work on unmount. A timeout or canceled browser request is not evidence that the server did not execute the operation.
4. Add one repeater with stable item identity. Cover add, reorder, delete, errors on a nested field, and the effect of simultaneous local edits and a delayed response.
5. Keep browser response merging, authorization, and persistence in their respective ownership boundaries. Business mutations use explicit idempotency where duplicate execution matters.

**Exit criteria.** A delayed response cannot overwrite a newer edit or resurrect a removed row. Unknown component calls are rejected. A live update and submit run in defined order. Wrong types, invalid paths, and oversized payloads fail predictably.

### 4. Prove persistence and reuse across interfaces

1. Save the quote and its line items in one transaction. Resolve child rows under the parent and tenant, authorizing each operation as required. Handle rollback on a failed child write.
2. Add the business audit and outbox behavior at the application transaction boundary where the operation requires them. Run external delivery after commit.
3. Ensure the browser, MCP, and any later API route use the same operation rules and typed inputs. Keep exposures explicit. Write operations available to agents should support the product's approval and idempotency rules.
4. Verify create and update, repeated requests, foreign child ownership, unauthorized access, and rollback. Keep database integration tests separate from the portable HTTP contract fixtures where needed.

**Exit criteria.** The product can demonstrate one business operation end to end with consistent authorization and validated writes. A failed transaction leaves no partial data or published event. Replaying a protected write does not duplicate business effects.

### 5. Release and extend

1. On a clean checkout, build the Go framework, verify backend and browser behavior, build and pack the npm package, and consume both from a clean starter app. Check compatible and mismatched contract versions.
2. Verify app and contributor CLIs independently, including the production dependency boundary, the starter recipe's dry run, and the tagged template download. Exercise the published web and CLI starter paths.
3. Validate generated documentation, ecosystem manifests, and the website catalog. Link the framework version and the compatible frontend release from each release entry.
4. Repeat the pattern for additional form components, table filters, action modals, and other features as products require them. Treat localization, accessibility, and browser behavior as contract work with fixtures.
5. Track the independent release tasks in the existing framework roadmap. These include the release line, boot and feature registration, the DX boundary, optional Go runtime tracing, and one versioned documentation source.

**Exit criteria.** A clean host can fetch a tagged framework, install the compatible npm package, scaffold and build an application, and reproduce the documented workflow. The contributor tools stay outside the host graph. The public site presents verified capabilities and matching docs.

## Open decisions with decision gates

| Question | Decision gate |
| --- | --- |
| How broad should the condition language become? | Extend it only when the first slice needs a rule the current operators cannot express. Include matching Go and React cases for each new operator. |
| When should the browser receive partial nodes? | Introduce them when the first live form needs a structural update. Compare the complexity and behavior against replacing the relevant form as a whole. |
| Where should form state live? | Keep request-neutral state under `forms`, wire behavior under panel delivery and the frontend runtime, and durable business data under the product operation. Adopt an extra state abstraction only if existing types cannot express the ownership cleanly. |
| When should Database or Studio become a separate repository? | Split once a product has its own lifecycle and a stable dependency on a published framework or product interface. |
| When should Rust be introduced? | Benchmark a real workload, specify the boundary, and show that improvement survives integration and deployment costs. |
| When should direct Filament dependencies be reconsidered? | Review release stability, Laravel compatibility, the public package contract and its dependency graph, and a working integration on the Feluqa stack. |

## Completion checklist

- [ ] Feluqa's page, form, error, and action contract has one maintained source and generated validation.
- [ ] The first quote form is verified in React, through HTTP, and at the typed operation boundary.
- [ ] Browser and Go conditions have matching semantics and server authorization is verified independently.
- [ ] Stale responses, concurrent edits, protected values, and nested item identity have regression coverage.
- [ ] The product transaction verifies ownership, rollback, audit, and idempotency where applicable.
- [ ] The framework and frontend build together and install as versioned artifacts into a clean host.
- [ ] The starter and both CLIs are validated independently, with DX isolation enforced.
- [ ] The docs and website consume release and package metadata and expose matching versioned documentation.
- [ ] Any reused code records upstream provenance and carries the applicable notices.

## Implementation status

- The framework uses a generated JSON Schema from its TypeScript wire types.
  Go and React run the same condition fixtures. The quote HTTP case uses the
  real Inertia, select lookup, submit, and MCP routes and verifies the typed
  submit handler.
- The browser case covers conditional visibility and required state, dependent
  choices with delayed responses, read-only values, and repeater reorder and
  removal. The React runtime serializes state-changing requests and checks
  the revision before applying form data effects.
- ERP has a SQLite quote store and panel plugin. Database tests cover tenant
  and line ownership, rollback, audit and outbox writes, and idempotency.
  Account provisioning and delivery of committed outbox events are host
  responsibilities. Approval comes from the host's trusted actor resolver.
- The website checkout serves the generated catalog, versioned docs, and Go
  import metadata. Website routing and Markdown rendering are verified locally.
- The contributor CLI runs the wire contract check during release preflight.
  Both application starter modes, the application CLI, and the contributor CLI
  build against the framework checkout using scratch module files.
- Filament's dictionary reader was copied with its MIT notice. The rest of
  the work uses Feluqa's Go packages, Inertia routes, and React runtime. General
  server-side component registration and partial subtree response support
  remain beyond the quote workflow.

### Publication gates

The starter path still needs its real Git checkout and release origin. Its
release recipe stops at the checkout check in this workspace. After creating
release commits in the owning repositories, publish a matching Go module and
npm package, rebuild the embedded panel bundle through the framework release
workflow, and test the tagged starter download. Deploy the website and verify
Go vanity imports against the public endpoint. Local builds and routed tests
provide evidence for the release candidate. They do not establish live
publication or deployment.
