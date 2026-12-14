import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const definitionsDirectory = resolve(packageRoot, 'src/elements');
const outputPath = resolve(packageRoot, 'src/contracts.generated.json');
const requiredTopLevelFields = [
  'name',
  'version',
  'tag',
  'purpose',
  'attributes',
  'properties',
  'events',
  'accessibility',
  'cssCustomProperties',
];

// Step 1: load the component-owned definitions and reject incomplete contracts.
const iconContract = JSON.parse(
  await readFile(resolve(definitionsDirectory, 'icon.contract.json'), 'utf8'),
);
for (const field of requiredTopLevelFields) {
  if (!Object.hasOwn(iconContract, field)) throw new Error(`Icon contract is missing "${field}".`);
}
if (!/^feluqa-[a-z][a-z0-9-]*$/.test(iconContract.tag)) {
  throw new Error(`Invalid custom element tag in icon contract: ${iconContract.tag}`);
}
if (
  !Array.isArray(iconContract.attributes) ||
  !Array.isArray(iconContract.properties) ||
  !Array.isArray(iconContract.events)
) {
  throw new Error('Icon contract attributes, properties, and events must be arrays.');
}
for (const attribute of iconContract.attributes) {
  if (!attribute.name || !attribute.type || !Object.hasOwn(attribute, 'default')) {
    throw new Error(
      `Incomplete attribute definition in icon contract: ${attribute.name ?? '(unknown)'}`,
    );
  }
}
for (const token of iconContract.cssCustomProperties) {
  if (!token.name?.startsWith('--feluqa-') || !token.type || !Object.hasOwn(token, 'default')) {
    throw new Error(`Invalid CSS token in icon contract: ${token.name ?? '(unknown)'}`);
  }
}

// Step 2: write the contract index or report stale output in check mode.
const generatedOutput = `${JSON.stringify({ schemaVersion: 1, components: { icon: iconContract } }, null, 2)}\n`;
if (process.argv.includes('--check')) {
  let currentOutput = '';
  try {
    currentOutput = await readFile(outputPath, 'utf8');
  } catch {
    throw new Error('Generated component contracts are missing. Run npm run contracts:generate.');
  }
  if (currentOutput !== generatedOutput) {
    throw new Error('Generated component contracts are stale. Run npm run contracts:generate.');
  }
} else {
  await writeFile(outputPath, generatedOutput);
}
