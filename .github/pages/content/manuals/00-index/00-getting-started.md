---
title: "Getting started"
manual-title: "Feluqa documentation"
manual-description: "Application and framework documentation for Feluqa."
manual-icon: ../../../../assets/brand/logos/mark-ink.png
manual-route: docs/{page}
description: "Start a Feluqa application and prepare the Go and frontend toolchains."
---
## Requirements

- Go 1.27.5
- Node.js `26.15.0`, selected from `.nvmrc`, for frontend work
- npm and the packages in `package-lock.json`

The Go application can run without rebuilding the frontend because the
framework provides its bundled panel assets. Frontend development requires
Node.js and npm.

## Create and start the web application

Once the starter release is published, use the Feluqa application CLI:

```sh
feluqa new company-portal --web
cd company-portal
go mod tidy
go run . key:generate
go run . migrate
go run .
```

Run the commands from the starter root. The key command creates `.env` from
`.env.example`; keep the generated file out of version control. The local
server listens at `http://localhost:8000`.

## Starter routes

- `/` renders the embedded HTML site.
- `/panel` opens the read-only demonstration panel.
- `/api/welcome` returns the sample API response.
- `/up` is the health route.

Run `go run . app:about` to list these entry points from the application CLI.
