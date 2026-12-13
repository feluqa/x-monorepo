import type { Plugin } from 'vite';

const virtualEntryId = 'virtual:feluqa-html-elements';
const resolvedVirtualEntryId = `\0${virtualEntryId}`;

export default function feluqaHtml(): Plugin {
  return {
    name: 'feluqa-html-elements',
    enforce: 'pre',

    resolveId(id: string): string | undefined {
      return id === virtualEntryId ? resolvedVirtualEntryId : undefined;
    },

    load(id: string): string | undefined {
      if (id !== resolvedVirtualEntryId) return undefined;

      // Step 1: resolve package-owned runtime files from this published entrypoint.
      const runtimeUrl = new URL('./register.js', import.meta.url).pathname;
      const spriteUrl = `${new URL('./assets/feluqa-icons.svg', import.meta.url).pathname}?url`;
      const manifestUrl = new URL('./assets/feluqa-assets.json', import.meta.url).pathname;
      const tokensUrl = new URL('./tokens/tokens.css', import.meta.url).pathname;

      // Step 2: configure icon assets and explicitly start document enhancements.
      return [
        `import { configureIconAssets, FeluqaHTML, registerElements } from ${JSON.stringify(runtimeUrl)};`,
        `import iconSpriteUrl from ${JSON.stringify(spriteUrl)};`,
        `import iconManifest from ${JSON.stringify(manifestUrl)};`,
        `import ${JSON.stringify(tokensUrl)};`,
        'configureIconAssets(iconSpriteUrl, iconManifest);',
        'registerElements();',
        'FeluqaHTML.start(document);',
      ].join('\n');
    },

    transformIndexHtml() {
      return [
        {
          tag: 'script',
          attrs: { type: 'module' },
          children: `import ${JSON.stringify(virtualEntryId)};`,
          injectTo: 'head',
        },
      ];
    },

    config() {
      return { build: { manifest: true } };
    },
  };
}
