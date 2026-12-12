---
title: "ERP"
description: "The ERP quote workflow supports individual and business customers,"
---
The ERP quote workflow supports individual and business customers,
tenant-scoped accounts, and line items. The host applies the quote storage
schema and supplies the authenticated actor through the ERP plugin. The ERP
operation handles input rules, authorization, transaction rollback, and
idempotency. Audit and outbox records commit with the quote.

The panel's new quote page is mounted at `quotes/new` within its configured
prefix. The same operation validates calls from an enabled MCP surface.
An agent needs approval from the host's trusted actor resolver. Account
provisioning and outbox delivery belong to the host.
