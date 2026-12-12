# Feluqa CLI

Build the application CLI with `go build -o feluqa .` and place the binary
on your PATH. Then run:

```sh
feluqa new my-site --web
feluqa new my-tool --cli
```

Web is the default. Both modes download the latest stable `feluqa-starter.zip` release
asset from `feluqa/x-monorepo`. They create standalone applications, not ERP modules.
The console variant uses `templates/cli` from that release and contains only
application bootstrapping and console commands. ERP modules, including CRM,
belong to the ERP product in `products/erp/`.

This is a Feluqa application using `feluqa.Run`, `feluqa.Options`, and `feluqa.Command`; Laravel Go powers the runtime underneath. The entry point is
`main.go`, `bootstrap/app.go` wires the app, and `commands/` contains its
console commands. Run `feluqa new --help` for the command options.
