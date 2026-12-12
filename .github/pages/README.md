# Feluqa site pages

Manuals are listed by ID in `content/manuals/index.json`. Each manual's
`index.md` front matter defines its title, description, icon, route, and
ordered page-to-file mapping. Each Markdown page keeps its title and summary
in its own front matter. There are no per-manual JSON metadata files.

The `index` manual serves `/docs/<page>`, including the contributor guide at `/docs/contributing/`. The `design-system` manual serves
`/docs/design-system/<page>`. The documentation shell reads attributes from
`content/docs.html`; the shared router fills its selector and page list from
the Markdown front matter.

Marked and DOMPurify run from the checked-in browser distributions in
`assets/vendor/`.
