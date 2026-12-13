import type { Plugin } from 'vite';

const virtualId = 'virtual:feluqa-html-elements';
const resolvedId = '\0' + virtualId;
export default function feluqaHtml(): Plugin {
  return {
    name: 'feluqa-html-elements',
    enforce: 'pre',
    resolveId(id) { if (id === virtualId) return resolvedId; },
    load(id) { if (id === resolvedId) return `import {registerElements} from ${JSON.stringify(new URL('./register.js', import.meta.url).pathname)}; registerElements();`; },
    transformIndexHtml() { return [{ tag: 'script', attrs: { type: 'module' }, children: `import ${JSON.stringify(virtualId)};`, injectTo: 'head' }]; },
    config() { return { build: { manifest: true } }; },
  };
}
