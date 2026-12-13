const tag = 'feluqa-icon';

const HTMLElementBase = globalThis.HTMLElement ?? (class {} as typeof HTMLElement);
class FeluqaIcon extends HTMLElementBase {
  static observedAttributes = ['name', 'sprite', 'decorative'];

  connectedCallback(): void { this.render(); }
  attributeChangedCallback(): void { if (this.isConnected) this.render(); }

  private render(): void {
    const name = this.getAttribute('name') ?? '';
    const sprite = this.getAttribute('sprite');
    const decorative = this.hasAttribute('decorative');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '1em'); svg.setAttribute('height', '1em');
    svg.setAttribute('fill', 'none'); svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2'); svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    if (decorative) svg.setAttribute('aria-hidden', 'true');
    else { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', this.getAttribute('aria-label') || name); }
    if (sprite && /^[a-zA-Z0-9/_-]+$/.test(name)) {
      const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      const url = new URL(sprite, document.baseURI);
      url.hash = `${url.hash ? url.hash.slice(1) + '-' : ''}${name.replace('/', '--')}`;
      use.setAttribute('href', url.href); svg.append(use);
    } else {
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', '12'); circle.setAttribute('cy', '12'); circle.setAttribute('r', '9');
      const question = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      question.setAttribute('d', 'M9.6 9a2.5 2.5 0 1 1 4.2 1.8c-1 .9-1.8 1.4-1.8 3');
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'path'); dot.setAttribute('d', 'M12 17h.01');
      svg.append(circle, question, dot);
    }
    this.replaceChildren(svg);
  }
}

export function registerElements(root: ParentNode = document): void {
  if (!('customElements' in globalThis)) return;
  const current = customElements.get(tag);
  if (current && current !== FeluqaIcon) throw new Error(`Custom element collision: <${tag}> is already registered.`);
  if (!current) customElements.define(tag, FeluqaIcon);
  if (root instanceof Document) return;
}

const roots = new WeakMap<ParentNode, Map<string, Node[]>>();
const bindingPath = /^item(?:\.[A-Za-z_$][\w$]*)*$/;
const attributes = new Set(['title','lang','dir','role','class','hidden','value','name','type','placeholder','required','disabled','checked','selected','multiple','min','max','step','autocomplete','href','target','rel','src','alt','width','height','loading']);
function ownPath(item: unknown, path: string): unknown {
  if (!bindingPath.test(path)) return undefined;
  let value: unknown = item;
  for (const part of path.split('.').slice(1)) {
    if (!value || typeof value !== 'object' || !Object.hasOwn(value, part)) return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}
function safeUrl(value: string, image: boolean): boolean {
  try { const u = new URL(value, document.baseURI); return ['https:', 'http:'].includes(u.protocol) && (u.origin === location.origin || u.protocol === 'https:') && (!image || !['javascript:', 'data:'].includes(u.protocol)); } catch { return false; }
}
function emit(root: ParentNode, key: string, reason: string): void {
  const target = root instanceof HTMLElement ? root : document;
  target.dispatchEvent(new CustomEvent('feluqa:repeat-error', { bubbles: true, detail: { key, reason } }));
}

export const FeluqaHTML = {
  setItems(root: ParentNode, key: string, items: unknown[]): void {
    if (!Array.isArray(items)) { emit(root, key, 'invalid-items'); return; }
    const owners = roots.get(root) ?? new Map<string, Node[]>(); roots.set(root, owners);
    for (const node of owners.get(key) ?? []) node.parentNode?.removeChild(node);
    owners.set(key, []);
    const templates = Array.from(root.querySelectorAll<HTMLTemplateElement>(`template[data-feluqa-each="${CSS.escape(key)}"]`));
    if (!templates.length) { emit(root, key, 'missing-template'); return; }
    for (const template of templates) {
      const parent = template.parentNode;
      if (!parent) continue;
      parent.querySelectorAll(`[data-feluqa-fallback-for="${CSS.escape(key)}"]`).forEach(n => n.remove());
      const created = owners.get(key)!;
      items.forEach((item, index) => {
        const fragment = template.content.cloneNode(true) as DocumentFragment;
        const top = Array.from(fragment.children);
        for (const el of top) { el.setAttribute('data-feluqa-index', String(index)); if (index === 0) el.setAttribute('data-feluqa-first','true'); if (index === items.length - 1) el.setAttribute('data-feluqa-last','true'); }
        const all = [...top, ...Array.from(fragment.querySelectorAll('*'))];
        for (const el of all) {
          for (const attr of Array.from(el.attributes)) {
            if (attr.name === 'data-feluqa-text') {
              const value = ownPath(item, attr.value); el.textContent = value == null || typeof value === 'object' ? '' : String(value); el.removeAttribute(attr.name);
            } else if (attr.name.startsWith('data-feluqa-attr-')) {
              const target = attr.name.slice('data-feluqa-attr-'.length); const value = ownPath(item, attr.value); el.removeAttribute(attr.name);
              if (!(attributes.has(target) || /^aria-[a-z-]+$/.test(target)) || target.startsWith('on') || target === 'style' || target === 'id') { emit(root,key,'forbidden-attribute'); continue; }
              if (value == null || typeof value === 'object') continue;
              if ((target === 'href' || target === 'src') && !safeUrl(String(value), target === 'src')) { emit(root,key,'unsafe-url'); continue; }
              if (target === 'loading' && !['lazy','eager'].includes(String(value))) continue;
              if (['hidden','required','disabled','checked','selected','multiple'].includes(target)) { if (value) el.setAttribute(target,''); else el.removeAttribute(target); }
              else el.setAttribute(target,String(value));
            }
          }
        }
        const added = Array.from(fragment.childNodes); parent.insertBefore(fragment, template); created.push(...added);
      });
    }
  },
  start(root: ParentNode = document): void {
    for (const script of root.querySelectorAll('script[type="application/json"][data-feluqa-items]')) {
      const key = script.getAttribute('data-feluqa-items')!;
      try { const value: unknown = JSON.parse(script.textContent || ''); if (!Array.isArray(value)) throw new Error(); this.setItems(root,key,value); }
      catch { emit(root,key,'invalid-json'); }
    }
  },
};

export { registerElements as register };
