import { createHash } from 'node:crypto';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { XMLParser, XMLValidator } from 'fast-xml-parser';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const parser = new XMLParser({
  attributeNamePrefix: '',
  ignoreAttributes: false,
  processEntities: false,
  preserveOrder: true,
  trimValues: false,
});
const allowedElements = new Set([
  'svg',
  'g',
  'path',
  'circle',
  'rect',
  'line',
  'polyline',
  'polygon',
  'ellipse',
]);
const allowedIllustrationElements = new Set([
  ...allowedElements,
  'defs',
  'title',
  'desc',
  'use',
  'clipPath',
  'mask',
  'linearGradient',
  'radialGradient',
  'stop',
]);
const allowedAttributes = new Set([
  'viewBox',
  'd',
  'fill',
  'fill-rule',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-dasharray',
  'stroke-dashoffset',
  'opacity',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'x',
  'y',
  'x1',
  'y1',
  'x2',
  'y2',
  'width',
  'height',
  'points',
  'transform',
  'fill-opacity',
  'stroke-opacity',
  'vector-effect',
  'clip-rule',
  'xmlns',
  'aria-hidden',
  'role',
  'data-slot',
]);
const allowedIllustrationAttributes = new Set([
  ...allowedAttributes,
  'id',
  'href',
  'offset',
  'stop-color',
  'stop-opacity',
  'gradientUnits',
  'gradientTransform',
  'spreadMethod',
  'clip-path',
  'mask',
  'preserveAspectRatio',
  'focusable',
  'aria-label',
  'xlink',
]);
const svgNamespace = 'http://www.w3.org/2000/svg';
const escapeXml = (value) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
const localName = (name) => name.split(':').at(-1);

function fail(message) {
  throw new Error(message);
}

function validateNode(
  node,
  assetId,
  illustration = false,
  references = new Set(),
  ids = new Set(),
) {
  const name = Object.keys(node).find((key) => key !== ':@');
  const tagName = name ? localName(name) : undefined;
  const elementAllowList = illustration ? allowedIllustrationElements : allowedElements;
  const attributeAllowList = illustration ? allowedIllustrationAttributes : allowedAttributes;
  if (!name || !tagName || !elementAllowList.has(tagName))
    fail(`${assetId}: forbidden or missing SVG element ${name ?? '(unknown)'}`);
  const attributes = node[':@'] ?? {};
  for (const [attribute, value] of Object.entries(attributes)) {
    const key = localName(attribute);
    if (!attributeAllowList.has(key) || key.toLowerCase().startsWith('on'))
      fail(`${assetId}: forbidden SVG attribute ${key}`);
    if (key === 'id') ids.add(String(value));
    if (key === 'href') {
      if (!illustration || !String(value).startsWith('#'))
        fail(`${assetId}: external SVG href is forbidden`);
      references.add(String(value).slice(1));
    }
    if (key !== 'xmlns') {
      const text = String(value);
      const urlReferences = [...text.matchAll(/url\(\s*#([A-Za-z0-9_.:-]+)\s*\)/g)];
      if (/javascript:|data:|https?:|url\s*\(/i.test(text) && urlReferences.length === 0)
        fail(`${assetId}: external or executable SVG reference`);
      for (const reference of urlReferences) references.add(reference[1]);
    }
  }
  const children = node[name];
  if (!Array.isArray(children)) return;
  for (const child of children) {
    if (child['#text']?.trim() && tagName !== 'title' && tagName !== 'desc')
      fail(`${assetId}: unexpected SVG text content`);
    if (Object.keys(child).some((key) => key !== ':@' && key !== '#text'))
      validateNode(child, assetId, illustration, references, ids);
  }
}

function serializeNode(node) {
  if (typeof node['#text'] === 'string') return escapeXml(node['#text']);
  const name = Object.keys(node).find((key) => key !== ':@');
  if (!name) return '';
  const attributes = Object.entries(node[':@'] ?? {})
    .map(([key, value]) => ` ${localName(key)}="${escapeXml(String(value))}"`)
    .join('');
  const children = node[name];
  if (!Array.isArray(children) || children.length === 0)
    return `<${localName(name)}${attributes}/>`;
  return `<${localName(name)}${attributes}>${children.map(serializeNode).join('')}</${localName(name)}>`;
}

function validateBinaryAsset(asset, bytes) {
  const extension = asset.extension?.toLowerCase();
  if (!extension) fail(`${asset.id}: binary assets need an explicit extension`);

  if (asset.kind === 'font') {
    const signature = bytes.subarray(0, 4).toString('ascii');
    const valid =
      (extension === '.woff2' && signature === 'wOF2') ||
      (extension === '.woff' && signature === 'wOFF') ||
      (extension === '.otf' && signature === 'OTTO') ||
      (extension === '.ttf' && bytes.subarray(0, 4).equals(Buffer.from([0, 1, 0, 0])));
    if (!valid) fail(`${asset.id}: font extension does not match its file signature`);
    return;
  }

  if (asset.kind !== 'illustration') fail(`${asset.id}: unsupported asset kind ${asset.kind}`);
  const isPng =
    extension === '.png' &&
    bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isJpeg =
    extension === '.jpg' || extension === '.jpeg'
      ? bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
      : false;
  const isWebp =
    extension === '.webp' &&
    bytes.subarray(0, 4).toString('ascii') === 'RIFF' &&
    bytes.subarray(8, 12).toString('ascii') === 'WEBP';
  const isAvif =
    extension === '.avif' && bytes.subarray(4, 12).toString('ascii').includes('ftypavif');
  if (!isPng && !isJpeg && !isWebp && !isAvif)
    fail(`${asset.id}: unsupported or invalid illustration file signature`);
}

async function readCatalog() {
  const path = resolve(packageRoot, 'manifest.json');
  const catalog = JSON.parse(await readFile(path, 'utf8'));
  if (catalog.schemaVersion !== 1 || !Array.isArray(catalog.assets))
    fail('manifest.json must use schemaVersion 1 and contain an assets array');
  const entries = new Map();
  for (const asset of catalog.assets) {
    if (
      !asset.id ||
      !asset.path ||
      !asset.kind ||
      !asset.provenance?.source ||
      !Array.isArray(asset.provenance?.licenses) ||
      !Array.isArray(asset.provenance?.notices) ||
      !/^[a-f0-9]{64}$/.test(asset.integrity?.sha256 ?? '')
    ) {
      fail(`incomplete asset provenance record: ${asset.id ?? '(unknown)'}`);
    }
    if (entries.has(asset.id)) fail(`duplicate asset ID: ${asset.id}`);
    entries.set(asset.id, asset);
  }
  return entries;
}

async function build() {
  const [, , ...args] = process.argv;
  const outputIndex = args.indexOf('--out');
  if (outputIndex < 0 || !args[outputIndex + 1])
    fail(
      'usage: node scripts/build-assets.mjs --out <directory> [--icons id,id] [--illustrations id,id] [--fonts id,id]',
    );
  const outDir = resolve(process.cwd(), args[outputIndex + 1]);
  const sourceDirectoryIndex = args.indexOf('--source-dir');
  if (sourceDirectoryIndex >= 0 && !args[sourceDirectoryIndex + 1]) {
    fail('--source-dir requires a directory path');
  }
  const iconSourceDirectory =
    sourceDirectoryIndex >= 0 ? resolve(process.cwd(), args[sourceDirectoryIndex + 1]) : undefined;
  const selectedIds = new Set();
  if (args.includes('--all')) {
    const catalog = await readCatalog();
    for (const id of catalog.keys()) selectedIds.add(id);
  }
  for (const kind of ['icons', 'illustrations', 'fonts']) {
    const index = args.indexOf(`--${kind}`);
    if (index >= 0)
      for (const id of (args[index + 1] ?? '').split(',').filter(Boolean))
        selectedIds.add(id.includes('/') ? id : `${kind.slice(0, -1)}/${id}`);
  }
  const catalog = await readCatalog();
  const selected = [...selectedIds].sort().map((id) => {
    const asset = catalog.get(id);
    if (!asset) fail(`unknown or unreviewed asset: ${id}`);
    return asset;
  });
  await mkdir(outDir, { recursive: true });
  const notices = new Map();
  const output = [];
  const iconSymbols = [];
  for (const asset of selected) {
    // Step 1: locate the selected source and enforce its package boundary.
    let sourcePath = resolve(packageRoot, asset.path);
    if (asset.kind === 'icon' && iconSourceDirectory && asset.sourceFile) {
      if (
        basename(asset.sourceFile) !== asset.sourceFile ||
        !/^[a-z0-9-]+$/.test(asset.sourceFile)
      ) {
        fail(`${asset.id}: invalid copied source filename`);
      }
      const copiedSourcePath = resolve(iconSourceDirectory, `${asset.sourceFile}.svg`);
      try {
        await access(copiedSourcePath);
        sourcePath = copiedSourcePath;
      } catch {
        // Extra catalog icons remain sourced from html-assets when not in defaults.
      }
    }
    if (!(asset.kind === 'icon' && iconSourceDirectory)) {
      const pathFromRoot = relative(packageRoot, sourcePath);
      if (isAbsolute(pathFromRoot) || pathFromRoot === '..' || pathFromRoot.startsWith(`..${sep}`))
        fail(`${asset.id}: source path escapes the package`);
    }
    const raw = await readFile(sourcePath);
    const sourceHash = createHash('sha256').update(raw).digest('hex');
    if (sourceHash !== asset.integrity.sha256) {
      fail(`${asset.id}: source checksum does not match its provenance manifest`);
    }
    const sizeLimit = asset.kind === 'icon' ? 200_000 : 10 * 1024 * 1024;
    if (raw.byteLength > sizeLimit) fail(`${asset.id}: asset exceeds the configured size limit`);
    const source = raw.toString('utf8');
    if (asset.kind !== 'icon') {
      let outputBytes = raw;
      if (asset.kind === 'illustration' && asset.extension === '.svg') {
        // Validate and sanitize standalone SVG illustrations while keeping them separate from icon sprites.
        if (/<!DOCTYPE|<!ENTITY/i.test(source))
          fail(`${asset.id}: doctype and entity declarations are forbidden`);
        const validation = XMLValidator.validate(source, { allowBooleanAttributes: false });
        if (validation !== true) fail(`${asset.id}: malformed SVG XML (${validation.err.msg})`);
        const parsed = parser.parse(source);
        const root = parsed.find((node) => Object.hasOwn(node, 'svg'));
        if (!root || root[':@']?.xmlns !== svgNamespace)
          fail(`${asset.id}: invalid SVG root or namespace`);
        const references = new Set();
        const ids = new Set();
        validateNode(root, asset.id, true, references, ids);
        if (!root[':@']?.viewBox || !/^[\d.+\-\s]+$/.test(root[':@'].viewBox)) {
          fail(`${asset.id}: SVG illustrations need a valid viewBox`);
        }
        for (const reference of references) {
          if (!ids.has(reference))
            fail(`${asset.id}: unresolved internal SVG reference #${reference}`);
        }
        outputBytes = Buffer.from(serializeNode(root), 'utf8');
      } else {
        validateBinaryAsset(asset, raw);
      }
      const fileName = `${createHash('sha256').update(asset.id).digest('hex').slice(0, 16)}${asset.extension}`;
      await writeFile(resolve(outDir, fileName), outputBytes);
      output.push({ id: asset.id, kind: asset.kind, file: fileName });
      continue;
    }
    if (/<!DOCTYPE|<!ENTITY/i.test(source))
      fail(`${asset.id}: doctype and entity declarations are forbidden`);
    const validation = XMLValidator.validate(source, { allowBooleanAttributes: false });
    if (validation !== true) fail(`${asset.id}: malformed XML (${validation.err.msg})`);
    const parsed = parser.parse(source);
    const root = parsed.find((node) => Object.hasOwn(node, 'svg'));
    if (!root) fail(`${asset.id}: missing SVG root element`);
    if (root[':@']?.xmlns !== svgNamespace) fail(`${asset.id}: unexpected SVG namespace`);
    validateNode(root, asset.id);
    const viewBox = root[':@']?.viewBox;
    if (!viewBox || !/^[\d.+\-\s]+$/.test(viewBox)) fail(`${asset.id}: invalid or missing viewBox`);
    // Step 2: collect all required upstream notices before generating output.
    for (const notice of asset.provenance.notices) {
      if (!notices.has(notice)) {
        const noticePath = resolve(packageRoot, 'notices', `${notice}.txt`);
        notices.set(notice, await readFile(noticePath, 'utf8'));
      }
    }
    // Step 3: create deterministic icon symbols or copy validated binary assets.
    if (asset.kind === 'icon') {
      const hash = createHash('sha256')
        .update(`feluqa-icon-sprite-v1\0${asset.id}`)
        .digest('hex')
        .slice(0, 16);
      const symbol = `feluqa-icon-${hash}`;
      const children = root.svg.filter((node) =>
        Object.keys(node).some((key) => key !== ':@' && key !== '#text'),
      );
      const rootPresentationAttributes = [
        'fill',
        'fill-rule',
        'stroke',
        'stroke-width',
        'stroke-linecap',
        'stroke-linejoin',
        'stroke-dasharray',
        'stroke-dashoffset',
      ];
      const symbolAttributes = rootPresentationAttributes
        .filter((attribute) => root[':@']?.[attribute] !== undefined)
        .map((attribute) => ` ${attribute}="${escapeXml(String(root[':@'][attribute]))}"`)
        .join('');
      iconSymbols.push(
        `<symbol id="${symbol}" viewBox="${escapeXml(viewBox)}"${symbolAttributes}>${children.map(serializeNode).join('')}</symbol>`,
      );
      output.push({ id: asset.id, kind: 'icon', symbol, viewBox });
    } else {
      const fileName = `${createHash('sha256').update(asset.id).digest('hex').slice(0, 16)}${asset.extension}`;
      await writeFile(resolve(outDir, fileName), raw);
      output.push({ id: asset.id, kind: asset.kind, file: fileName });
    }
  }
  // Step 4: write a stable runtime manifest and only the matching license notices.
  if (iconSymbols.length) {
    await writeFile(
      resolve(outDir, 'feluqa-icons.svg'),
      `<svg xmlns="http://www.w3.org/2000/svg">${iconSymbols.join('')}</svg>\n`,
    );
  }
  await writeFile(
    resolve(outDir, 'feluqa-assets.json'),
    `${JSON.stringify({ schemaVersion: 1, assets: output }, null, 2)}\n`,
  );
  const licenseNotice = [
    '# Selected asset notices',
    '',
    'These notices apply only to assets listed in `feluqa-assets.json`.',
    '',
  ];
  for (const [name, text] of [...notices.entries()].sort(([left], [right]) =>
    left.localeCompare(right),
  )) {
    licenseNotice.push(`## ${name}`, '', text.trim(), '');
  }
  await writeFile(resolve(outDir, 'LICENSES.md'), `${licenseNotice.join('\n')}\n`);
}

build().catch((error) => {
  console.error(`html-assets: ${error.message}`);
  process.exitCode = 1;
});
