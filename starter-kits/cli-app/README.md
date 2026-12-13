# Feluqa CLI app starter

This console-only application uses Feluqa's `feluqa.Options`, `feluqa.Command`, and
`feluqa.com/console` APIs. Laravel Go provides the runtime underneath.

```sh
go mod tidy
go run . list
go run . hello
```

Register new commands in `commands.All()`. Application wiring stays in
`bootstrap.Options()`.
