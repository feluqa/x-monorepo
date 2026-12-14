import { createHash } from 'node:crypto';
import { readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import { dirname, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as prettier from 'prettier';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const featherDerived = new Set(
  `airplay alert-circle alert-octagon alert-triangle aperture arrow-down-circle arrow-down-left arrow-down-right arrow-down arrow-left-circle arrow-left arrow-right-circle arrow-right arrow-up-circle arrow-up-left arrow-up-right arrow-up at-sign calendar cast check chevron-down chevron-left chevron-right chevron-up chevrons-down chevrons-left chevrons-right chevrons-up circle clipboard clock code columns command compass corner-down-left corner-down-right corner-left-down corner-left-up corner-right-down corner-right-up corner-up-left corner-up-right crosshair database divide-circle divide-square dollar-sign download external-link feather frown hash headphones help-circle info italic key layout life-buoy link-2 link loader lock log-in log-out maximize meh minimize minimize-2 minus-circle minus-square minus monitor moon more-horizontal more-vertical move music navigation-2 navigation octagon pause-circle percent plus-circle plus-square plus power radio rss search server share shopping-bag sidebar smartphone smile square table-2 tablet target terminal trash-2 trash triangle tv type upload x-circle x-octagon x-square x zoom-in zoom-out`.split(
    ' ',
  ),
);
const featherRenamedIcons = new Map([
  ['triangle-alert', 'alert-triangle'],
  ['circle-help', 'help-circle'],
  ['circle-question-mark', 'help-circle'],
  ['trash', 'trash-2'],
]);
const groups = {
  lucide: {
    license: 'ISC',
    url: 'https://github.com/lucide-icons/lucide',
    licenseUrl: 'https://github.com/lucide-icons/lucide/blob/main/LICENSE',
  },
  heroicons: {
    license: 'MIT',
    url: 'https://github.com/tailwindlabs/heroicons',
    licenseUrl: 'https://github.com/tailwindlabs/heroicons/blob/master/LICENSE',
  },
};
const assets = [];
for (const [collection, provenance] of Object.entries(groups)) {
  const dir = resolve(root, 'icons', collection);
  const names = (await readdir(dir, { recursive: true }))
    .filter((name) => name.endsWith('.svg'))
    .sort();
  for (const name of names) {
    const file = resolve(dir, name);
    const path = relative(root, file).split(sep).join('/');
    const fileName = name.slice(0, -4);
    if (collection === 'lucide' && /(?:^|-)logo(?:-|$)/i.test(fileName)) continue;
    const style =
      collection === 'heroicons'
        ? { o: 'outline', s: 'solid', m: 'mini', c: 'micro' }[fileName[0]]
        : null;
    const icon =
      collection === 'heroicons'
        ? `${{ outline: 'heroicons', solid: 'heroicons-solid', mini: 'heroicons-mini', micro: 'heroicons-micro' }[style]}/${fileName.slice(2)}`
        : fileName;
    const derived =
      collection === 'lucide' && featherDerived.has(featherRenamedIcons.get(icon) ?? icon);
    const variant =
      collection === 'heroicons'
        ? { o: '24/outline', s: '24/solid', m: '20/solid', c: '16/solid' }[fileName[0]]
        : null;
    if (collection === 'heroicons' && !variant) continue;
    const license = derived ? ['ISC', 'MIT-Feather'] : [provenance.license];
    const bytes = await readFile(file);
    assets.push({
      id: collection === 'heroicons' ? icon : `${collection}/${icon}`,
      kind: 'icon',
      path,
      sourceFile: fileName,
      integrity: { sha256: createHash('sha256').update(bytes).digest('hex') },
      provenance: {
        source: provenance.url,
        sourcePath:
          collection === 'heroicons'
            ? `optimized/${variant}/${fileName.slice(2)}.svg`
            : `icons/${fileName}.svg`,
        collection,
        licenses: license,
        notices: license,
        licenseSources: derived ? [groups.lucide.licenseUrl] : [provenance.licenseUrl],
        review: 'source path, source-group license, and source checksum recorded',
      },
    });
  }
}

// Explicit records are required for assets without a reviewed source-group license.
const reviewedProvenance = JSON.parse(await readFile(resolve(root, 'provenance.json'), 'utf8'));
if (reviewedProvenance.schemaVersion !== 1 || !Array.isArray(reviewedProvenance.assets)) {
  throw new Error('provenance.json must use schemaVersion 1 and contain an assets array.');
}
const knownIds = new Set(assets.map((asset) => asset.id));
const knownPaths = new Set(assets.map((asset) => asset.path));
const canonicalPackageRoot = await realpath(root);
for (const [index, record] of reviewedProvenance.assets.entries()) {
  if (typeof record !== 'object' || record === null || Array.isArray(record)) {
    throw new Error(`Explicit provenance entry at index ${index} must be an object.`);
  }
  const validKind = ['icon', 'illustration', 'font'].includes(record.kind);
  const expectedDirectories = {
    icon: ['icons/simple-icons/', 'icons/custom/'],
    illustration: ['illustrations/'],
    font: ['fonts/'],
  };
  const validReviewDate =
    typeof record.reviewedOn === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(record.reviewedOn) &&
    Number.isFinite(Date.parse(record.reviewedOn)) &&
    new Date(record.reviewedOn).toISOString().slice(0, 10) === record.reviewedOn;
  if (
    typeof record.id !== 'string' ||
    typeof record.path !== 'string' ||
    !validKind ||
    typeof record.source !== 'string' ||
    !record.source.startsWith('https://') ||
    !Array.isArray(record.licenses) ||
    record.licenses.length === 0 ||
    !Array.isArray(record.notices) ||
    record.notices.length === 0 ||
    !Array.isArray(record.licenseSources) ||
    typeof record.reviewedBy !== 'string' ||
    record.reviewedBy.trim().length === 0 ||
    !validReviewDate
  ) {
    throw new Error(
      `Incomplete explicit provenance record: ${record.id ?? record.path ?? '(unknown)'}`,
    );
  }
  if (knownIds.has(record.id) || knownPaths.has(record.path)) {
    throw new Error(`Duplicate provenance ID or path: ${record.id} (${record.path})`);
  }
  if (record.path.includes('..') || record.path.startsWith('/')) {
    throw new Error(`Asset path must be package-relative: ${record.path}`);
  }
  if (!expectedDirectories[record.kind].some((directory) => record.path.startsWith(directory))) {
    throw new Error(
      `Explicit provenance path is outside its kind-specific directory: ${record.path}`,
    );
  }
  const allowedExtensions = {
    icon: ['.svg'],
    illustration: ['.svg', '.png', '.jpg', '.jpeg', '.webp', '.avif'],
    font: ['.woff2', '.woff', '.otf', '.ttf'],
  };
  if (!allowedExtensions[record.kind].some((extension) => record.path.endsWith(extension))) {
    throw new Error(`Unsupported source extension for ${record.kind}: ${record.path}`);
  }
  if (
    record.extension !== undefined &&
    (typeof record.extension !== 'string' || !record.path.endsWith(record.extension))
  ) {
    throw new Error(`Declared extension does not match source path: ${record.path}`);
  }
  if (!/^[a-z0-9-]+\/[a-z0-9/-]+$/.test(record.id)) {
    throw new Error(`Invalid logical asset ID: ${record.id}`);
  }
  if (record.licenses.some((license) => typeof license !== 'string' || !license)) {
    throw new Error(`Invalid license list for ${record.id}`);
  }
  if (record.licenseSources.some((url) => typeof url !== 'string' || !url.startsWith('https://'))) {
    throw new Error(`Invalid license source URL for ${record.id}`);
  }
  if (record.notices.some((notice) => typeof notice !== 'string' || !/^[A-Z0-9-]+$/.test(notice))) {
    throw new Error(`Invalid license notice ID for ${record.id}`);
  }
  if (record.id.startsWith('simple-icons/') && !record.trademarkGuidance) {
    throw new Error(`Simple Icons asset needs trademarkGuidance: ${record.id}`);
  }
  if (
    record.kind === 'icon' &&
    record.id.startsWith('custom/') &&
    (!record.rightsHolder || !record.redistributionGrant)
  ) {
    throw new Error(`Custom artwork needs rightsHolder and redistributionGrant: ${record.id}`);
  }
  const sourcePath = resolve(root, record.path);
  const canonicalSourcePath = await realpath(sourcePath);
  const pathFromPackageRoot = relative(canonicalPackageRoot, canonicalSourcePath);
  if (pathFromPackageRoot.startsWith(`..${sep}`) || pathFromPackageRoot === '..') {
    throw new Error(`Asset resolves outside the package: ${record.path}`);
  }
  const bytes = await readFile(canonicalSourcePath);
  for (const notice of record.notices) {
    await readFile(resolve(root, 'notices', `${notice}.txt`));
  }
  assets.push({
    id: record.id,
    kind: record.kind,
    path: record.path,
    extension: record.extension,
    sourceFile: record.sourceFile,
    integrity: { sha256: createHash('sha256').update(bytes).digest('hex') },
    provenance: {
      source: record.source,
      sourcePath: record.path,
      licenses: record.licenses,
      notices: record.notices,
      licenseSources: record.licenseSources ?? [],
      attribution: record.attribution,
      trademarkGuidance: record.trademarkGuidance,
      rightsHolder: record.rightsHolder,
      redistributionGrant: record.redistributionGrant,
      review: 'explicit per-asset provenance record',
      reviewedBy: record.reviewedBy,
      reviewedOn: record.reviewedOn,
    },
  });
  knownIds.add(record.id);
  knownPaths.add(record.path);
}
const manifestPath = resolve(root, 'manifest.json');
const prettierOptions = (await prettier.resolveConfig(manifestPath)) ?? {};
const formattedManifest = await prettier.format(JSON.stringify({ schemaVersion: 1, assets }), {
  ...prettierOptions,
  parser: 'json',
});
await writeFile(manifestPath, formattedManifest);
