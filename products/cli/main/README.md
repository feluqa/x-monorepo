<p align="center">
  <a href="https://feluqa.com/"><img src="https://raw.githubusercontent.com/feluqa/.github/main/assets/brand/logos/wordmark-color.png" alt="Feluqa" width="420"></a>
</p>

# Feluqa CLI

**Create web, HTML, and console applications with one command.**

`feluqa new` downloads the latest stable Feluqa starter release and prepares the
selected starter kit. Choose a Feluqa web application, a standalone HTML app,
or a console application with bootstrapping and commands.

## Install

Clone the [CLI repository](https://github.com/feluqa/cli) and run
`go build -o feluqa .` from its root. Put the resulting binary on your `PATH`.
See [getting started](https://feluqa.com/docs/v0.4.0/getting-started.md) for the
Go and application requirements.

## Create an application

```sh
feluqa new my-site --web
feluqa new my-tool --cli
```

The web application is the default. HTML apps use Vite and Feluqa browser
elements without Go or React; console apps use Go without web handlers or
frontend packages. The `--html` option becomes usable with the starter release
that includes the published `@feluqa/html-elements` package. Run
`feluqa new --help` for the available options, then follow the README generated
with the application.

## Contributing

Read the [contributor guides](https://github.com/feluqa/docs/tree/main/contributing).

## Need help?

[Report a bug or request a feature](https://github.com/feluqa/cli/issues/new).

## License

[Eclipse Public License 2.0](LICENSE).
