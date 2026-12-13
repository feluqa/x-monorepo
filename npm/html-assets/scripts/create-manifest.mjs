import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const featherDerived = new Set(
  `airplay alert-circle alert-octagon alert-triangle aperture arrow-down-circle arrow-down-left arrow-down-right arrow-down arrow-left-circle arrow-left arrow-right-circle arrow-right arrow-up-circle arrow-up-left arrow-up-right arrow-up at-sign calendar cast check chevron-down chevron-left chevron-right chevron-up chevrons-down chevrons-left chevrons-right chevrons-up circle clipboard clock code columns command compass corner-down-left corner-down-right corner-left-down corner-left-up corner-right-down corner-right-up corner-up-left corner-up-right crosshair database divide-circle divide-square dollar-sign download external-link feather frown hash headphones help-circle info italic key layout life-buoy link-2 link loader lock log-in log-out maximize meh minimize minimize-2 minus-circle minus-square minus monitor moon more-horizontal more-vertical move music navigation-2 navigation octagon pause-circle percent plus-circle plus-square plus power radio rss search server share shopping-bag sidebar smartphone smile square table-2 tablet target terminal trash-2 trash triangle tv type upload x-circle x-octagon x-square x zoom-in zoom-out`.split(
    ' ',
  ),
);
const groups = {
  lucide: {
    license: 'ISC',
    url: 'https://github.com/lucide-icons/lucide/blob/main/icons',
    licenseUrl: 'https://github.com/lucide-icons/lucide/blob/main/LICENSE',
  },
  heroicons: {
    license: 'MIT',
    url: 'https://github.com/tailwindlabs/heroicons/blob/master/optimized',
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
    const derived = collection === 'lucide' && featherDerived.has(icon);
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
        source:
          collection === 'heroicons'
            ? `${provenance.url.replace('/tree/', '/blob/')}/${variant}/${fileName.slice(2)}.svg`
            : `${provenance.url.replace('/tree/', '/blob/')}/${fileName}.svg`,
        collection,
        licenses: license,
        notices: license,
        licenseSources: derived
          ? [groups.lucide.licenseUrl, 'https://github.com/lucide-icons/lucide/blob/main/LICENSE']
          : [provenance.licenseUrl],
        review: 'source path, source-group license, and source checksum recorded',
      },
    });
  }
}
await writeFile(
  resolve(root, 'manifest.json'),
  `${JSON.stringify({ schemaVersion: 1, assets }, null, 2)}\n`,
);
