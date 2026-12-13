# Feluqa package manifests

Feluqa repositories use `package.json` as the shared discovery manifest for the
Feluqa ecosystem. It gives the website, documentation index, command-line
tools, and architecture tooling one machine-readable place to discover a
repository or catalogued package.

This use of `package.json` does not make every repository an npm package.
Repositories that are not published to npm set `private` to `true`; the
manifest still provides Feluqa display and catalog metadata. Technical identity
comes from the package manager: npm `name`, or the Go module path and package directory.

## Example

```json
{
  "name": "@feluqa/forms",
  "description": "Field options, validation, form schemas and data decoding.",
  "license": "EPL-2.0",
  "private": true,
  "homepage": "https://feluqa.com/forms/docs",
  "feluqa": {
    "$schema": "https://feluqa.com/schema/package.json",
    "type": {
      "kind": "package",
      "target": "server",
      "category": "core",
      "layer": 2
    },
    "name": {
      "en": "Forms",
      "fr": "Formulaires"
    },
    "description": {
      "en": "Field options, validation, form schemas and data decoding.",
      "fr": "Options de champs, validation, schémas de formulaires et décodage des données."
    },
    "icon": "lucide/text-cursor-input",
    "status": "beta",
    "since": "0.3.0"
  }
}
```

The root npm `name` and `description` remain strings. The nested Feluqa display
name and description are locale maps with English as the required fallback;
add other BCP 47 locale keys as translations are available. The catalog icon
and status live only inside `feluqa`.

The schema validates the content of the `feluqa` object and is defined by
[`../schema/feluqa-package.schema.json`](../schema/feluqa-package.schema.json).

## Sources of truth

Keep each kind of information in its owning format:

| Information | Source of truth |
| --- | --- |
| Go module path, Go version, Go module dependencies | `go.mod` and `go.sum` |
| npm package version, npm dependencies, scripts, exports and publish settings | npm fields in `package.json` |
| Feluqa catalog kind, display name, status and capabilities | `package.json` under `feluqa` |
| Git destinations of a split release | `feluqa.repo` and optional `feluqa.mirrors` |
| Product direction and repository policy | Feluqa documentation |

Do not add a second dependency or identity system under `feluqa`. Go module
paths and imports are defined by `go.mod` and Go source. npm package names and
dependency edges use the standard `name`, `dependencies`, `devDependencies`,
and `peerDependencies` fields.

The root standard fields keep their normal ecosystem meaning. In particular,
`name`, `description`, `license`, `repository`, `homepage`, and `private` stay
at the top level. Do not duplicate `version` or `license` inside `feluqa`.
`since` means the Feluqa release that introduced the catalog item; it is not
the current repository or npm release version.

## Catalog fields

Every discoverable Feluqa unit has a `feluqa.type`, `feluqa.name`, and
`feluqa.status`. The `feluqa.type` object groups `kind`,
`target`, `category`, optional `layer`, and optional `tags`. `kind` describes the
structural nature of the unit, `target` describes where it runs, and
`category` describes its ecosystem or business role. Optional `tags` add
specific facets without creating a new enum value for every combination.

Use the small structural kind vocabulary:

| Kind | Use |
| --- | --- |
| `framework` | The framework root itself |
| `package` | A reusable package, including framework packages and extensions |
| `app` | A hosted or end-user application |
| `cli` | A command-line tool, for app developers or contributors |
| `starter` | A scaffold used to create another project |

Targets are `web`, `desktop`, `mobile`, `server`, and `cross-platform`. They
describe runtime destinations, not business areas. The field is optional for
things without a single runtime target, such as documentation and starters.

Categories are `core`, `product`, `erp`, and `documentation`. The Feluqa
website is an `app` with target `web` and category `core`. ERP is an `app`
with category `erp`; CRM and ERP extensions are `package` entries in category
`erp`. An ERP extension adds the `extension` tag. The shared frontend is a
`package`, target `web`, category `core`. Framework root is kind `framework`;
each separately catalogued unit inside it is kind `package`.

The standard npm root `type` field is separate from `feluqa.type`; when
present it must be `commonjs` or `module`. The current frontend and application
starter use `module`. Go-only repositories omit the npm root `type` field.

Use `stable`, `beta`, `experimental`, or `planned` for `status`.
`feluqa.type.layer` is the declared position in a layered architecture, on a
scale from 0 to 6. Framework catalog owners declare a layer, and their Go
subpackages inherit it. Catalog entries outside a layered architecture omit
it. An explicit 0 is a foundation layer. Omitting the field leaves the
entry unclassified by layer. Kind, target, and category describe separate
properties and cannot determine import direction. The catalog publishes
the declared value under `type.layer`. `provides` describes capabilities an
extension contributes to the ecosystem; it does not duplicate identity or
dependency declarations.

The SDK exposes `sdk.PackageKind`, `sdk.Target`, `sdk.Category`, and `sdk.PackageLayer` in
`feluqa.com/sdk`, grouped by `sdk.PackageType`. The enum types
provide `Parse...`, `Valid`, and `All...` functions. `PackageLayer.Valid`
checks the numeric range. The contributor CLI
validates these values and carries the grouped type into its generated
catalog. The JSON Schema mirrors the same vocabularies for non-Go consumers.

## Discovery and ownership

One manifest describes one catalog entry. A Go subpackage without its own
display metadata inherits the nearest owning manifest. Add a nested manifest
only when that directory is independently named, documented, or governed by
architecture rules. This keeps a large Go module from duplicating its root
metadata in every directory.

Declare the primary split destination in `feluqa.repo` as an object with
`type: "git"` and a full `url`. List optional secondary destinations in
`feluqa.mirrors`, each with the same shape. The objects accept HTTPS or SSH
URLs and can point to GitHub, GitLab, Gitea, or another Git host. Supply
authentication separately using your Git configuration or SSH agent.

Example Feluqa fields with illustrative mirrors:

```json
{
  "repo": {
    "type": "git",
    "url": "https://github.com/feluqa/www.feluqa.com"
  },
  "mirrors": [
    {"type": "git", "url": "https://gitlab.com/feluqa/www.feluqa.com"},
    {"type": "git", "url": "ssh://git@git.example.org/feluqa/www.feluqa.com.git"}
  ]
}
```

Contributor tools derive the source directory from the manifest's location.
Nested packages shipped with the parent leave the field absent. The starter
ZIP is released through the monorepo and leaves the field absent as well.

Use `feluqa-framework repo:list` to see each discovered source path,
destination role, and Git URL. npm's optional root `repository` is used for the
published frontend package to link to its source. Feluqa tools use
`feluqa.repo` and `feluqa.mirrors` for split destinations.

The website and tooling should discover entries by reading these manifests,
not by maintaining parallel package lists. They can then build package pages,
documentation links, dependency maps, release views, and CLI discovery from
the same data. A generated index is a cache or build artifact, never a second
hand-maintained source of truth.

## Private and publishable repositories

`private: true` prevents npm publication. It does not mean the repository is
secret, internal-only, or excluded from the Feluqa catalog. A future Go module
or GitHub repository can have this manifest without becoming an npm package.
Only the frontend package currently uses npm publication fields such as
`version`, `exports`, and `publishConfig`.

## Adding a repository or package

1. Add the standard npm fields and Feluqa metadata to its `package.json`.
2. Choose a kind from the ecosystem vocabulary; package identity comes from
   the Go module path/package directory or npm package name.
3. Declare `feluqa.repo` if the unit has a split destination.
4. Validate the `feluqa` object against the published schema and run the
   applicable architecture and release checks.

The framework currently checks its catalog manifests as part of its
architecture test. The standalone schema is intended to let the site,
contributor CLI, and future repositories validate the same contract without
depending on framework internals.
