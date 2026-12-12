# Feluqa application

Read README.md for local setup and the application layout. Bootstrap wires
providers, routes register endpoints, and handlers implement request behavior.

Keep runtime packages independent from local build and setup tools. Use
published dependencies in go.mod and package.json. Store local credentials
in .env and keep generated binaries, frontend assets, and database files
outside version control.

Check Go changes with go build ./... and go test ./.... For frontend changes,
run npm run typecheck and npm run build after npm ci.
