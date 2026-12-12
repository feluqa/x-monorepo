# Feluqa site

Publish this directory's parent as the repository root of `feluqa/.github`
using GitHub Pages. Serve the checked-in files directly. The site uses
`index.html` as a shared shell and `404.html` to hand direct links such as
`/docs/forms/` back to the browser router. The initial response for a deep
link is HTTP 404, followed by the shell restoring the requested URL.

The sidebar in `content/docs.html` pairs the public URLs with the Markdown
under `content/manual/`. These files are the published copies of the
monorepo's articles. Update a published copy when changing its source article.
The design system reads its guides from `../design-system/guides/`.

Marked and DOMPurify run from the local browser distributions in
`assets/vendor/`, alongside their licenses.
