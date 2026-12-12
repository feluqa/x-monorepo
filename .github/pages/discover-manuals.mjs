import { readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const pagesRoot = dirname(fileURLToPath(import.meta.url));
const manualsRoot = join(pagesRoot, "content", "manuals");
const ordered = (a, b) => a.localeCompare(b, "en", { numeric: true });

async function markdownFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries.sort((a, b) => ordered(a.name, b.name))) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await markdownFiles(path));
    else if (entry.isFile() && entry.name.endsWith(".md")) files.push(path);
  }
  return files;
}

const manuals = [];
for (const entry of (await readdir(manualsRoot, { withFileTypes: true })).sort((a, b) => ordered(a.name, b.name))) {
  if (!entry.isDirectory()) continue;
  const directory = join(manualsRoot, entry.name);
  const files = await markdownFiles(directory);
  if (files.length === 0) continue;
  manuals.push({
    directory: entry.name,
    pages: files.map(file => relative(directory, file).split(sep).join("/")),
  });
}

await writeFile(join(manualsRoot, "catalog.json"), `${JSON.stringify({ manuals }, null, 2)}\n`);
console.log(`Discovered ${manuals.length} manuals and ${manuals.reduce((n, item) => n + item.pages.length, 0)} pages.`);
