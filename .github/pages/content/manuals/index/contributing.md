---
title: "Contributing"
description: "How to contribute code, run checks, and prepare changes to Feluqa."
navigation: contribute
---

# Contributing

Feluqa is under active development, and breaking changes are expected. Go or
React experience is useful; Rust is optional and exploratory.

## Before changing code

- Read the repository README and the package README and `package.json` for the
  area you plan to change.
- Keep dependencies within the documented package layer rules. See the
  [monorepo guide](monorepo.en.md).
- Add or update tests for behavior changes and describe breaking changes.

## Open a pull request

1. Read the contributor instructions and check existing issues for related work.
2. Fork the repository or create a focused branch if you have access.
3. Run the checks relevant to your changes and include their results.
4. Open a pull request against `main`, explaining the change and its scope.

## Verification

Run the Go tests for backend changes and the frontend checks when touching the
shared frontend:

```sh
go test ./...
npm --prefix frontend run typecheck
npm --prefix frontend run test:smoke
```

The contributor CLI provides repository architecture and release workflows.
See the [package manifest guide](package-manifests.en.md) and the
[framework roadmap](framework-roadmap.en.md) for contributor-specific context.
