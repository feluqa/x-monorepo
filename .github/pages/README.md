# Feluqa site pages

The manuals are discovered from the filesystem by `discover-manuals.mjs`.
Numeric prefixes on directories and Markdown filenames define their display
order. The script writes the small `content/manuals/catalog.json` file listing
those paths for the browser router; page titles and summaries come from each
Markdown file's front matter. The first ordered page in each manual also holds
that manual's title, description, icon, and route in front matter.

The `00-index` manual serves `/docs/<page>`. The `01-design-system` manual
serves `/docs/design-system/<page>`. Run `node pages/discover-manuals.mjs` after
adding, removing, or renaming a manual page.

Marked and DOMPurify run from the checked-in browser distributions in
`assets/vendor/`.
