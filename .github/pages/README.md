# Monorepo site

Start the preview from the repository root:

```sh
python3 -m http.server --bind 127.0.0.1 8000
```

Open `http://127.0.0.1:8000/.github/`. The shared shell lives in
`.github/index.html`. The router loads the views in `pages/content/` and reads
documentation from the repository's `docs/` directory. For example,
`#docs/v0.4.0/packages/panel` opens `docs/v0.4.0/packages/panel.md`. The
documentation sidebar in `content/docs.html` lists the articles featured in
the menu. The design system reads its guides from `.github/design-system/guides/`.

The Markdown renderer loads the local browser distributions of Marked 16.4.2
and DOMPurify 3.4.18. Their licenses are in `assets/vendor/`.

To assemble an artifact with `index.html` at the hosting root, run:

```sh
python3 .github/pages/assets/build.py /tmp/feluqa-pages
```

The destination must be new. For GitHub Pages, upload the generated directory
from a GitHub Actions workflow configured as the Pages source.
