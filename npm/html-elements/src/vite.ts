import { readFile, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, isAbsolute, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import type { Plugin, ResolvedConfig } from 'vite';

export interface FeluqaHtmlOptions {
  /** Server-rendered template directories to scan for static icon names. */
  readonly viewDirs?: readonly string[];
  /** Icon names that only appear in server-side data or another dynamic source. */
  readonly iconAllowList?: readonly string[];
  /** The first catalog set searched when resolving an unqualified icon name. */
  readonly preferredIconSet?: string;
  /** Additional catalog sets searched after the preferred set. */
  readonly iconSets?: readonly string[];
}

interface IconAsset {
  readonly id: string;
  readonly kind: 'icon';
  readonly symbol: string;
  readonly viewBox: string;
}

interface RuntimeIconManifest {
  readonly schemaVersion: 1;
  readonly assets: readonly IconAsset[];
}

interface CatalogAsset {
  readonly id: string;
}

interface CatalogManifest {
  readonly schemaVersion: 1;
  readonly assets: readonly CatalogAsset[];
}

const virtualEntryId = 'virtual:feluqa-html-elements';
const resolvedVirtualEntryId = `\0${virtualEntryId}`;
const moduleSpecifierPattern =
  /\b(?:import|export)\s+(?:[^'";]*?\s+from\s*)?['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
const htmlResourcePattern =
  /<(?:script|link)\b[^>]*?\b(?:src|href)\s*=\s*(?:"([^"]+)"|'([^']+)')/gi;
const iconTagPattern = /<feluqa-icon\b([^>]*)>/gi;
const supportedViewExtensions = ['.html', '.php'];
const supportedModuleExtensions = ['.html', '.js', '.jsx', '.ts', '.tsx', '.vue', '.svelte'];

function filePathFromModuleUrl(relativePath: string): string {
  return fileURLToPath(new URL(relativePath, import.meta.url));
}

function collectInputEntries(config: ResolvedConfig): string[] {
  const input: unknown = config.build.rollupOptions.input;
  if (typeof input === 'string') return [input];
  if (Array.isArray(input))
    return input.filter((entry): entry is string => typeof entry === 'string');
  if (typeof input === 'object' && input !== null) {
    return Object.values(input).filter((entry): entry is string => typeof entry === 'string');
  }
  return ['index.html'];
}

function collectIconNames(source: string): string[] {
  const names: string[] = [];
  for (const tagMatch of source.matchAll(iconTagPattern)) {
    const attributes = tagMatch[1] ?? '';
    const nameMatch = /(?:^|\s)name\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attributes);
    const name = nameMatch?.[1] ?? nameMatch?.[2];
    if (name?.trim()) names.push(name.trim());
  }
  return names;
}

function resolveIconId(
  name: string,
  availableIds: ReadonlySet<string>,
  preferredSet: string,
  additionalSets: readonly string[],
): string | undefined {
  if (name.includes('/')) return availableIds.has(name) ? name : undefined;

  const orderedSets = [preferredSet, ...additionalSets.filter((set) => set !== preferredSet)];
  for (const set of orderedSets) {
    const candidate = `${set}/${name}`;
    if (availableIds.has(candidate)) return candidate;
  }
  return undefined;
}

async function readDirectoryFiles(directory: string): Promise<string[]> {
  const files: string[] = [];
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch {
    return files;
  }

  for (const entry of entries) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await readDirectoryFiles(path)));
      continue;
    }
    if (entry.isFile() && supportedViewExtensions.some((extension) => path.endsWith(extension))) {
      files.push(path);
    }
  }
  return files;
}

export default function feluqaHtml(options: FeluqaHtmlOptions = {}): Plugin {
  let config: ResolvedConfig;
  let spritePath = filePathFromModuleUrl('./assets/feluqa-icons.svg');
  let manifestPath = filePathFromModuleUrl('./assets/feluqa-assets.json');
  let spriteContent = '';
  let runtimeManifest: RuntimeIconManifest = { schemaVersion: 1, assets: [] };

  return {
    name: 'feluqa-html-elements',
    enforce: 'pre',

    configResolved(resolvedConfig) {
      config = resolvedConfig;
    },

    async buildStart() {
      // Step 1: scan the Vite entry graph and configured server-rendered views.
      const requestedNames = new Set(options.iconAllowList ?? []);
      const visitedFiles = new Set<string>();
      const inputFiles = collectInputEntries(config).map((entry) =>
        isAbsolute(entry) ? entry : resolve(config.root, entry),
      );

      const scanInput = async (file: string): Promise<void> => {
        const normalizedFile = file.split('?')[0];
        if (
          !normalizedFile ||
          visitedFiles.has(normalizedFile) ||
          normalizedFile.includes('/node_modules/') ||
          !supportedModuleExtensions.includes(extname(normalizedFile).toLowerCase())
        )
          return;
        visitedFiles.add(normalizedFile);
        let source: string;
        try {
          source = await readFile(normalizedFile, 'utf8');
        } catch {
          return;
        }
        this.addWatchFile(normalizedFile);
        for (const name of collectIconNames(source)) requestedNames.add(name);

        // Follow local imports so icons in the actual entry graph are included.
        const importSpecifiers = [...source.matchAll(moduleSpecifierPattern)]
          .map((match) => match[1] ?? match[2])
          .filter((specifier): specifier is string => Boolean(specifier));
        for (const match of source.matchAll(htmlResourcePattern)) {
          const specifier = match[1] ?? match[2];
          if (specifier) importSpecifiers.push(specifier);
        }
        for (const specifier of importSpecifiers) {
          const resolved = await this.resolve(specifier, normalizedFile, { skipSelf: true });
          if (!resolved || resolved.external || resolved.id.startsWith('\0')) continue;
          await scanInput(resolved.id);
        }
      };

      for (const inputFile of inputFiles) await scanInput(inputFile);
      for (const viewDirectory of options.viewDirs ?? []) {
        const absoluteDirectory = isAbsolute(viewDirectory)
          ? viewDirectory
          : resolve(config.root, viewDirectory);
        for (const file of await readDirectoryFiles(absoluteDirectory)) {
          this.addWatchFile(file);
          const source = await readFile(file, 'utf8');
          for (const name of collectIconNames(source)) requestedNames.add(name);
        }
      }

      // Step 2: resolve names against the package defaults and optional catalog.
      const defaultManifest = JSON.parse(
        await readFile(manifestPath, 'utf8'),
      ) as RuntimeIconManifest;
      const defaultIds = new Set(defaultManifest.assets.map((asset) => asset.id));
      const preferredSet = options.preferredIconSet ?? 'lucide';
      const defaultIconNames = new Set<string>(defaultIds);
      for (const id of defaultIds) {
        const [set, name, ...rest] = id.split('/');
        if (set === 'lucide' && name && rest.length === 0) defaultIconNames.add(name);
      }

      const extraNames = [...requestedNames].filter(
        (name) => !resolveIconId(name, defaultIconNames, preferredSet, options.iconSets ?? []),
      );
      if (extraNames.length === 0) {
        runtimeManifest = defaultManifest;
        spriteContent = await readFile(spritePath, 'utf8');
        return;
      }

      const appRequire = createRequire(resolve(config.root, 'package.json'));
      let catalogManifestPath: string;
      let assetBuilderPath: string;
      try {
        catalogManifestPath = appRequire.resolve('@feluqa/html-assets/manifest.json');
        assetBuilderPath = appRequire.resolve('@feluqa/html-assets/scripts/build-assets.mjs');
      } catch {
        for (const name of extraNames) {
          this.warn(
            `Icon "${name}" is not in the default Feluqa sprite. Add @feluqa/html-assets as a development dependency to include catalog icons.`,
          );
        }
        runtimeManifest = defaultManifest;
        spriteContent = await readFile(spritePath, 'utf8');
        return;
      }

      const catalog = JSON.parse(await readFile(catalogManifestPath, 'utf8')) as CatalogManifest;
      const catalogIds = new Set(catalog.assets.map((asset) => asset.id));
      const availableSets = [
        ...new Set(catalog.assets.map((asset) => asset.id.split('/')[0] ?? '')),
      ]
        .filter(Boolean)
        .sort();
      const selectedIds = new Set(defaultIds);
      for (const name of requestedNames) {
        const id = resolveIconId(name, catalogIds, preferredSet, options.iconSets ?? availableSets);
        if (id) selectedIds.add(id);
        else
          this.warn(
            `Icon "${name}" was not found in the installed Feluqa asset catalog; the runtime fallback will be used.`,
          );
      }

      // Step 3: generate one app sprite from copied defaults and selected catalog files.
      const appAssetsDirectory = resolve(config.cacheDir, 'feluqa-html-elements');
      const sourceIconsDirectory = filePathFromModuleUrl('./assets/default-icons');
      const buildResult = spawnSync(
        process.execPath,
        [
          assetBuilderPath,
          '--out',
          appAssetsDirectory,
          '--source-dir',
          sourceIconsDirectory,
          '--icons',
          [...selectedIds].sort().join(','),
        ],
        { cwd: config.root, encoding: 'utf8' },
      );
      if (buildResult.status !== 0) {
        throw new Error(
          `Feluqa icon asset build failed.\n${buildResult.stderr || buildResult.stdout}`,
        );
      }
      spritePath = resolve(appAssetsDirectory, 'feluqa-icons.svg');
      manifestPath = resolve(appAssetsDirectory, 'feluqa-assets.json');
      spriteContent = await readFile(spritePath, 'utf8');
      runtimeManifest = JSON.parse(await readFile(manifestPath, 'utf8')) as RuntimeIconManifest;
    },

    resolveId(id) {
      return id === virtualEntryId ? resolvedVirtualEntryId : undefined;
    },

    load(id) {
      if (id !== resolvedVirtualEntryId) return undefined;

      // Step 4: register the element runtime with the generated build assets.
      const runtimeUrl = filePathFromModuleUrl('./register.js');
      const tokensUrl = filePathFromModuleUrl('./tokens/tokens.css');
      return [
        `import { configureIconAssets, FeluqaHTML, registerElements } from ${JSON.stringify(runtimeUrl)};`,
        `import iconSpriteUrl from ${JSON.stringify(`${spritePath}?url&no-inline`)};`,
        `import iconManifest from ${JSON.stringify(manifestPath)};`,
        `import ${JSON.stringify(tokensUrl)};`,
        `configureIconAssets(iconSpriteUrl, iconManifest, ${JSON.stringify({
          preferredSet: options.preferredIconSet ?? 'lucide',
          includedSets: options.iconSets ?? [],
        })});`,
        'registerElements();',
        'FeluqaHTML.start(document);',
      ].join('\n');
    },

    transformIndexHtml: {
      order: 'pre',
      handler() {
        return [
          {
            tag: 'script',
            attrs: { type: 'module', src: virtualEntryId },
            injectTo: 'head',
          },
        ];
      },
    },

    generateBundle(_outputOptions, bundle) {
      // Step 5: publish the logical-to-hashed asset map used by backend adapters.
      const spriteAsset = Object.values(bundle).find(
        (output) => output.type === 'asset' && String(output.source) === spriteContent,
      );
      if (!spriteAsset || spriteAsset.type !== 'asset') {
        this.error('The Feluqa icon sprite was not emitted into the Vite build.');
      }
      const map = {
        schemaVersion: 1,
        buildId: createHash('sha256').update(spriteContent).digest('hex').slice(0, 16),
        sprite: spriteAsset.fileName,
        assets: runtimeManifest.assets,
      };
      this.emitFile({
        type: 'asset',
        fileName: 'assets/feluqa-assets.json',
        source: `${JSON.stringify(map, null, 2)}\n`,
      });
    },

    config() {
      return { build: { manifest: true } };
    },
  };
}
