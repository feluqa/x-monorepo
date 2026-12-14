import { cp, mkdir, readFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const assetsRoot = resolve(packageRoot, '../html-assets');
const iconIds = JSON.parse(
  await readFile(resolve(packageRoot, 'scripts/default-icons.json'), 'utf8'),
);
const rawIconDirectory = resolve(packageRoot, 'src/assets/default-icons');
const generatedDirectory = resolve(packageRoot, 'src/assets/generated');
const distDirectory = resolve(packageRoot, 'dist');

// Step 1: copy the curated source icons byte for byte from html-assets.
await rm(rawIconDirectory, { recursive: true, force: true });
await mkdir(rawIconDirectory, { recursive: true });
for (const id of iconIds) {
  const [collection, name] = id.split('/');
  if (collection !== 'lucide' || !name) throw new Error(`Unsupported default icon source: ${id}`);
  await cp(
    resolve(assetsRoot, 'icons', collection, `${name}.svg`),
    resolve(rawIconDirectory, `${name}.svg`),
  );
}

await rm(generatedDirectory, { recursive: true, force: true });

// Step 2: generate the package sprite and its public logical-name manifest.
const assetBuild = spawnSync(
  process.execPath,
  [
    resolve(assetsRoot, 'scripts/build-assets.mjs'),
    '--out',
    generatedDirectory,
    '--source-dir',
    rawIconDirectory,
    '--icons',
    iconIds.join(','),
  ],
  { cwd: packageRoot, stdio: 'inherit' },
);
if (assetBuild.status !== 0) throw new Error('Default icon sprite generation failed.');

// Step 3: compile strict TypeScript and stage static package assets for npm.
await rm(distDirectory, { recursive: true, force: true });

const contractBuild = spawnSync(
  process.execPath,
  [resolve(packageRoot, 'scripts/generate-contracts.mjs')],
  { cwd: packageRoot, stdio: 'inherit' },
);
if (contractBuild.status !== 0) throw new Error('Component contract generation failed.');

const typeBuild = spawnSync(
  process.execPath,
  [
    resolve(packageRoot, 'node_modules/typescript/bin/tsc'),
    '-p',
    resolve(packageRoot, 'tsconfig.json'),
  ],
  {
    cwd: packageRoot,
    stdio: 'inherit',
  },
);
if (typeBuild.status !== 0) throw new Error('TypeScript compilation failed.');
await cp(generatedDirectory, resolve(distDirectory, 'assets'), { recursive: true });
await cp(rawIconDirectory, resolve(distDirectory, 'assets/default-icons'), { recursive: true });
await mkdir(resolve(distDirectory, 'tokens'), { recursive: true });
await cp(
  resolve(packageRoot, 'src/tokens/tokens.css'),
  resolve(distDirectory, 'tokens/tokens.css'),
);
