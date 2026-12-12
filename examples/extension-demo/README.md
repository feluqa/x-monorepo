# Feluqa Extension Demo

A small, standalone Go module showing how to build a Feluqa extension. The
example contributes a `billing:status` command through Feluqa's package
lifecycle and is discovered by the static extension generator.

## Requirements

- Go 1.27.5 or newer in the Go 1.27 series
- Feluqa Framework 0.4.0 or newer

## Use the example in an application

After the `v0.1.0` extension tag and framework `v0.4.0` are published, add
the module to the application and select its Feluqa ID under the CRM capability
in the application's root `package.json`:

```sh
go get feluqa.com/extension-demo@v0.1.0
```

```json
{
  "feluqa": {
    "crm": ["billing"]
  }
}
```

Add the generator directive to a Go file in the application package, then
regenerate the static registry and run the command:

```go
//go:generate go run feluqa.com/sdk/cmd/feluqa-gen -output zz_feluqa_extensions_gen.go
```

```sh
go generate ./...
go run . billing:status
```

The generated registry imports this module and registers the extension with
`feluqa.com/sdk`. The host starts with `feluqa.Run` and uses the Feluqa command
and console APIs. No runtime module discovery is required.

## Extension structure

- `extension.go` exports `New() sdk.Extension`, identifies the extension, and
  registers its owned resources through `feluqa.Registrar`.
- `package.json` declares the extension ID and its CRM capability.
- `go.mod` is the source of the module path and framework version.

The code is intentionally small. Treat it as a starting example, not as a
billing implementation.

## License

This example is licensed under the Eclipse Public License 2.0. See [LICENSE](LICENSE).
