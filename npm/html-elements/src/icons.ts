export interface IconAsset {
  readonly id: string;
  readonly kind: 'icon';
  readonly symbol: string;
  readonly viewBox: string;
}

export interface IconAssetMap {
  readonly schemaVersion: 1;
  readonly assets: readonly IconAsset[];
}

export interface IconResolutionOptions {
  readonly preferredSet?: string;
  readonly includedSets?: readonly string[];
}

const iconTagName = 'feluqa-icon';
const iconConstructorBrand = Symbol.for('feluqa.html-elements.feluqa-icon');
const HTMLElementBase = globalThis.HTMLElement ?? (class {} as typeof HTMLElement);
let defaultSpriteUrl: string | undefined;
const iconsByName = new Map<string, IconAsset>();

export function configureIconAssets(
  url: string,
  manifest: IconAssetMap,
  options: IconResolutionOptions = {},
): void {
  // Step 1: resolve the package asset once and keep the sprite same-origin.
  const resolvedSpriteUrl = new URL(url, document.baseURI);
  if (
    resolvedSpriteUrl.origin !== location.origin ||
    resolvedSpriteUrl.protocol !== location.protocol
  ) {
    throw new TypeError('The Feluqa icon sprite must be served from the current origin.');
  }
  if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.assets)) {
    throw new TypeError('Unsupported Feluqa icon manifest.');
  }

  // Step 2: validate stable symbol identifiers before exposing them to SVG use.
  const nextIcons = new Map<string, IconAsset>();
  const iconsBySetAndName = new Map<string, Map<string, IconAsset>>();
  for (const icon of manifest.assets) {
    if (!/^[a-z0-9-]+(?:\/[a-z0-9-]+)+$/.test(icon.id)) {
      throw new TypeError(`Invalid icon identifier: ${icon.id}`);
    }
    if (!/^feluqa-icon-[a-f0-9]{16}$/.test(icon.symbol)) {
      throw new TypeError(`Invalid icon symbol identifier for ${icon.id}.`);
    }
    if (!/^[\d.+\-\s]+$/.test(icon.viewBox)) {
      throw new TypeError(`Invalid viewBox for ${icon.id}.`);
    }
    if (nextIcons.has(icon.id)) throw new TypeError(`Duplicate icon identifier: ${icon.id}`);
    nextIcons.set(icon.id, icon);
    const separator = icon.id.lastIndexOf('/');
    const set = icon.id.slice(0, separator);
    const name = icon.id.slice(separator + 1);
    const setIcons = iconsBySetAndName.get(set) ?? new Map<string, IconAsset>();
    setIcons.set(name, icon);
    iconsBySetAndName.set(set, setIcons);
  }

  // Step 3: publish explicit names and resolve bare names by configured set order.
  defaultSpriteUrl = resolvedSpriteUrl.href;
  iconsByName.clear();
  for (const icon of nextIcons.values()) {
    iconsByName.set(icon.id, icon);
  }
  const preferredSet = options.preferredSet ?? 'lucide';
  const setOrder = [
    preferredSet,
    ...(options.includedSets ?? []).filter((set) => set !== preferredSet),
  ];
  for (const set of iconsBySetAndName.keys()) {
    if (!setOrder.includes(set)) setOrder.push(set);
  }
  for (const set of setOrder) {
    for (const [name, icon] of iconsBySetAndName.get(set) ?? []) {
      if (!iconsByName.has(name)) iconsByName.set(name, icon);
    }
  }
}

class FeluqaIcon extends HTMLElementBase {
  static readonly [iconConstructorBrand] = true;
  static observedAttributes = ['name', 'decorative', 'aria-label'] as const;

  get name(): string {
    return this.getAttribute('name') ?? '';
  }

  set name(value: string) {
    if (value) this.setAttribute('name', value);
    else this.removeAttribute('name');
  }

  get decorative(): boolean {
    return this.hasAttribute('decorative');
  }

  set decorative(value: boolean) {
    if (value) this.setAttribute('decorative', '');
    else this.removeAttribute('decorative');
  }

  override get ariaLabel(): string {
    return this.getAttribute('aria-label') ?? '';
  }

  override set ariaLabel(value: string) {
    if (value) this.setAttribute('aria-label', value);
    else this.removeAttribute('aria-label');
  }

  connectedCallback(): void {
    this.render();
  }

  attributeChangedCallback(): void {
    if (this.isConnected) this.render();
  }

  private render(): void {
    const requestedName = this.name;
    const icon = iconsByName.get(requestedName) ?? iconsByName.get('circle-question-mark');
    const isDecorative = this.decorative;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');

    svg.setAttribute('viewBox', icon?.viewBox ?? '0 0 24 24');
    svg.setAttribute('width', '1em');
    svg.setAttribute('height', '1em');
    svg.setAttribute('aria-hidden', isDecorative ? 'true' : 'false');
    if (!isDecorative) {
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', this.ariaLabel || requestedName);
    }

    if (icon && defaultSpriteUrl) {
      const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      use.setAttribute('href', `${defaultSpriteUrl}#${icon.symbol}`);
      svg.append(use);
    }

    this.replaceChildren(svg);
  }
}

export function registerElements(): void {
  if (typeof customElements === 'undefined') return;
  const existing = customElements.get(iconTagName);
  if (existing === FeluqaIcon || (existing && Reflect.get(existing, iconConstructorBrand) === true))
    return;
  if (existing)
    throw new Error(`Custom element collision: <${iconTagName}> is already registered.`);
  customElements.define(iconTagName, FeluqaIcon);
}
