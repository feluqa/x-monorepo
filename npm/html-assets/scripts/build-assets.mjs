import { access, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = resolve(root, 'manifest.json');
try {
  await access(manifest);
  const data = JSON.parse(await readFile(manifest, 'utf8'));
  if (!Array.isArray(data.assets)) throw new Error('manifest must contain an assets array');
  for (const asset of data.assets) {
    if (!asset.id || !asset.path || !asset.kind || !asset.provenance?.license || !asset.provenance?.source) {
      throw new Error(`Asset record is missing identity or verified provenance: ${asset.id ?? asset.path ?? '(unknown)'}`);
    }
    if (asset.path.includes('..') || asset.path.startsWith('/')) throw new Error(`Asset path must be package-relative: ${asset.path}`);
  }
} catch (error) {
  console.error(`html-assets cannot be built: ${error.message}`);
  console.error('Add and review npm/html-assets/manifest.json with verified provenance for every included asset.');
  process.exitCode = 1;
}
