"""Assemble the static site for a host that serves index.html at its root."""

import argparse
from pathlib import Path
from shutil import copytree


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="New directory for the site")
    args = parser.parse_args()

    site = Path(__file__).resolve().parents[2]
    output = args.output.resolve()
    if output.is_relative_to(site) or output.is_relative_to(site.parent / "docs"):
        parser.error("Choose an output directory outside the site and docs sources.")
    output.mkdir(parents=True, exist_ok=False)

    for directory in (
        "assets", "pages/content", "design-system",
    ):
        copytree(site / directory, output / directory)
    copytree(site / "pages/assets", output / "pages/assets",
             ignore=lambda _, names: {"build.py", "__pycache__"}.intersection(names))
    copytree(site.parent / "docs", output / "docs", ignore=lambda _, names: {
        name for name in names if name.startswith(".")
    })
    shell = (site / "index.html").read_text(encoding="utf-8")
    (output / "index.html").write_text(
        shell.replace('data-docs-root="../docs/"', 'data-docs-root="docs/"'),
        encoding="utf-8",
    )
    (output / ".nojekyll").touch()


if __name__ == "__main__":
    main()
