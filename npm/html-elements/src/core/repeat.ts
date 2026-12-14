type RepeatRoot = ParentNode & EventTarget;
type BindingTarget = Element & { readonly tagName: string };

const generatedNodes = new WeakMap<ParentNode, Map<string, Node[]>>();
const itemPathPattern = /^item(?:\.[A-Za-z_$][\w$]*)*$/;
const forbiddenPathParts = new Set(['__proto__', 'prototype', 'constructor']);
const allowedAttributes = new Set([
  'title',
  'lang',
  'dir',
  'role',
  'class',
  'hidden',
  'value',
  'name',
  'type',
  'placeholder',
  'required',
  'disabled',
  'checked',
  'selected',
  'multiple',
  'min',
  'max',
  'step',
  'autocomplete',
  'href',
  'target',
  'rel',
  'src',
  'alt',
  'width',
  'height',
  'loading',
]);
const booleanAttributes = new Set([
  'hidden',
  'required',
  'disabled',
  'checked',
  'selected',
  'multiple',
]);
const allowedAriaAttributes = new Set([
  'aria-activedescendant',
  'aria-atomic',
  'aria-autocomplete',
  'aria-braillelabel',
  'aria-brailleroledescription',
  'aria-busy',
  'aria-checked',
  'aria-colcount',
  'aria-colindex',
  'aria-colindextext',
  'aria-colspan',
  'aria-controls',
  'aria-current',
  'aria-describedby',
  'aria-description',
  'aria-details',
  'aria-disabled',
  'aria-dropeffect',
  'aria-errormessage',
  'aria-expanded',
  'aria-flowto',
  'aria-grabbed',
  'aria-haspopup',
  'aria-hidden',
  'aria-invalid',
  'aria-keyshortcuts',
  'aria-label',
  'aria-labelledby',
  'aria-level',
  'aria-live',
  'aria-modal',
  'aria-multiline',
  'aria-multiselectable',
  'aria-orientation',
  'aria-owns',
  'aria-placeholder',
  'aria-posinset',
  'aria-pressed',
  'aria-readonly',
  'aria-relevant',
  'aria-required',
  'aria-roledescription',
  'aria-rowcount',
  'aria-rowindex',
  'aria-rowindextext',
  'aria-rowspan',
  'aria-selected',
  'aria-setsize',
  'aria-sort',
  'aria-valuemax',
  'aria-valuemin',
  'aria-valuenow',
  'aria-valuetext',
]);

function emitRepeatError(root: RepeatRoot, key: string, reason: string): void {
  root.dispatchEvent(
    new CustomEvent('feluqa:repeat-error', {
      bubbles: true,
      detail: { key, reason },
    }),
  );
}

function valueAtPath(item: unknown, path: string): unknown {
  if (!itemPathPattern.test(path)) return undefined;
  const parts = path.split('.').slice(1);
  if (parts.some((part) => forbiddenPathParts.has(part))) return undefined;
  let value: unknown = item;
  for (const part of parts) {
    if (typeof value !== 'object' || value === null || !Object.hasOwn(value, part))
      return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}

function isSafeUrl(value: string, attribute: 'href' | 'src'): boolean {
  try {
    const resolved = new URL(value, document.baseURI);
    const isRelative = !/^[a-z][a-z\d+.-]*:/i.test(value) && !value.startsWith('//');
    if (attribute === 'src')
      return isRelative ? resolved.origin === location.origin : resolved.protocol === 'https:';
    return isRelative
      ? resolved.origin === location.origin
      : ['https:', 'mailto:', 'tel:'].includes(resolved.protocol);
  } catch {
    return false;
  }
}

function supportsAttribute(element: BindingTarget, name: string): boolean {
  if (name === 'href' || name === 'target' || name === 'rel')
    return element.tagName === 'A' || element.tagName === 'AREA';
  if (
    name === 'src' ||
    name === 'alt' ||
    name === 'width' ||
    name === 'height' ||
    name === 'loading'
  )
    return element.tagName === 'IMG';
  const tagName = element.tagName;
  if (name === 'type') return tagName === 'INPUT' || tagName === 'BUTTON';
  if (name === 'placeholder') return tagName === 'INPUT' || tagName === 'TEXTAREA';
  if (name === 'required')
    return tagName === 'INPUT' || tagName === 'SELECT' || tagName === 'TEXTAREA';
  if (name === 'checked') return tagName === 'INPUT';
  if (name === 'selected') return tagName === 'OPTION';
  if (name === 'multiple') return tagName === 'INPUT' || tagName === 'SELECT';
  if (name === 'min' || name === 'max' || name === 'step') return tagName === 'INPUT';
  if (name === 'autocomplete')
    return tagName === 'FORM' || tagName === 'INPUT' || tagName === 'TEXTAREA';
  if (name === 'disabled')
    return ['INPUT', 'BUTTON', 'SELECT', 'OPTION', 'TEXTAREA'].includes(tagName);
  if (name === 'value')
    return ['INPUT', 'BUTTON', 'SELECT', 'OPTION', 'TEXTAREA'].includes(tagName);
  if (name === 'name') return ['INPUT', 'BUTTON', 'SELECT', 'TEXTAREA', 'FORM'].includes(tagName);
  return true;
}

function writeBinding(
  element: BindingTarget,
  name: string,
  value: unknown,
  root: RepeatRoot,
  key: string,
): void {
  if (!allowedAttributes.has(name) && !allowedAriaAttributes.has(name)) {
    emitRepeatError(root, key, 'forbidden-attribute');
    return;
  }
  if (!supportsAttribute(element, name)) {
    emitRepeatError(root, key, 'incompatible-attribute');
    return;
  }
  if (value === null || value === undefined || typeof value === 'object') {
    element.removeAttribute(name);
    return;
  }
  if ((name === 'href' || name === 'src') && !isSafeUrl(String(value), name)) {
    emitRepeatError(root, key, 'unsafe-url');
    return;
  }
  if (name === 'loading' && value !== 'lazy' && value !== 'eager') return;
  if (name === 'class') {
    const tokens = String(value).trim().split(/\s+/).filter(Boolean);
    if (tokens.some((token) => !/^[\w-]+$/.test(token))) {
      emitRepeatError(root, key, 'invalid-class-token');
      return;
    }
    element.setAttribute('class', tokens.join(' '));
    return;
  }
  if (booleanAttributes.has(name)) {
    if (value === true || value === 'true') element.setAttribute(name, '');
    else element.removeAttribute(name);
    return;
  }
  element.setAttribute(name, String(value));
}

function bindItem(
  fragment: DocumentFragment,
  item: unknown,
  index: number,
  count: number,
  root: RepeatRoot,
  key: string,
): void {
  const topLevel = Array.from(fragment.children);
  for (const element of topLevel) {
    element.setAttribute('data-feluqa-index', String(index));
    if (index === 0) element.setAttribute('data-feluqa-first', 'true');
    if (index === count - 1) element.setAttribute('data-feluqa-last', 'true');
  }

  const elements = Array.from(fragment.querySelectorAll('*'));
  for (const element of elements) {
    for (const attribute of Array.from(element.attributes)) {
      if (attribute.name === 'data-feluqa-text') {
        const value = valueAtPath(item, attribute.value);
        element.textContent =
          value === null || value === undefined || typeof value === 'object' ? '' : String(value);
        element.removeAttribute(attribute.name);
      } else if (attribute.name.startsWith('data-feluqa-attr-')) {
        const target = attribute.name.slice('data-feluqa-attr-'.length);
        const value = valueAtPath(item, attribute.value);
        element.removeAttribute(attribute.name);
        writeBinding(element, target, value, root, key);
      }
    }
    if (
      (element.tagName === 'A' || element.tagName === 'AREA') &&
      element.getAttribute('target') === '_blank'
    ) {
      element.setAttribute('rel', 'noopener noreferrer');
    }
  }
}

export const FeluqaHTML = {
  setItems(root: RepeatRoot, key: string, items: readonly unknown[]): void {
    if (!Array.isArray(items)) {
      emitRepeatError(root, key, 'invalid-items');
      return;
    }

    // Step 1: remove nodes created by the previous update for this collection.
    const roots = generatedNodes.get(root) ?? new Map<string, Node[]>();
    generatedNodes.set(root, roots);
    for (const node of roots.get(key) ?? []) node.parentNode?.removeChild(node);
    roots.set(key, []);

    // Step 2: resolve matching native templates and remove their fallback content.
    const templates = Array.from(
      root.querySelectorAll<HTMLTemplateElement>('template[data-feluqa-each]'),
    ).filter((template) => template.getAttribute('data-feluqa-each') === key);
    if (templates.length === 0) {
      emitRepeatError(root, key, 'missing-template');
      return;
    }

    // Step 3: clone and bind each item without parsing strings as markup.
    for (const template of templates) {
      const parent = template.parentNode;
      if (!parent) continue;
      for (const fallback of Array.from(parent.querySelectorAll('[data-feluqa-fallback-for]'))) {
        if (fallback.getAttribute('data-feluqa-fallback-for') === key) fallback.remove();
      }
      for (let index = 0; index < items.length; index += 1) {
        const fragment = template.content.cloneNode(true) as DocumentFragment;
        bindItem(fragment, items[index], index, items.length, root, key);
        const insertedNodes = Array.from(fragment.childNodes);
        parent.insertBefore(fragment, template);
        roots.get(key)?.push(...insertedNodes);
      }
    }
  },

  start(root: RepeatRoot = document): void {
    // Step 1: parse each JSON data script and reject duplicate collection keys.
    const itemsByKey = new Map<string, readonly unknown[]>();
    const scripts = Array.from(
      root.querySelectorAll<HTMLScriptElement>(
        'script[type="application/json"][data-feluqa-items]',
      ),
    );
    for (const script of scripts) {
      const key = script.getAttribute('data-feluqa-items');
      if (!key) continue;
      if (itemsByKey.has(key)) {
        emitRepeatError(root, key, 'duplicate-key');
        continue;
      }
      try {
        const value: unknown = JSON.parse(script.textContent ?? '');
        if (!Array.isArray(value)) throw new TypeError('repeat data must be an array');
        itemsByKey.set(key, value);
      } catch {
        emitRepeatError(root, key, 'invalid-json');
      }
    }
    // Step 2: render only the collections whose data passed validation.
    for (const [key, items] of itemsByKey) this.setItems(root, key, items);
  },
};
