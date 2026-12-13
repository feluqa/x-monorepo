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

const iconTagName = 'feluqa-icon';
const HTMLElementBase = globalThis.HTMLElement ?? (class {} as typeof HTMLElement);
let defaultSpriteUrl: string | undefined;
const iconsByName = new Map<string, IconAsset>();

export function configureIconAssets(url: string, manifest: IconAssetMap): void {
  defaultSpriteUrl = new URL(url, document.baseURI).href;
  iconsByName.clear();
  for (const icon of manifest.assets) {
    iconsByName.set(icon.id, icon);
    const [collection, name, ...extra] = icon.id.split('/');
    if (collection === 'lucide' && name && extra.length === 0) iconsByName.set(name, icon);
  }
}

class FeluqaIcon extends HTMLElementBase {
  static observedAttributes = ['name', 'decorative', 'aria-label'] as const;

  connectedCallback(): void {
    this.render();
  }

  attributeChangedCallback(): void {
    if (this.isConnected) this.render();
  }

  private render(): void {
    const requestedName = this.getAttribute('name') ?? '';
    const icon = iconsByName.get(requestedName) ?? iconsByName.get('circle-question-mark');
    const isDecorative = this.hasAttribute('decorative');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');

    svg.setAttribute('viewBox', icon?.viewBox ?? '0 0 24 24');
    svg.setAttribute('width', '1em');
    svg.setAttribute('height', '1em');
    svg.setAttribute('aria-hidden', isDecorative ? 'true' : 'false');
    if (!isDecorative) {
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', this.getAttribute('aria-label') || requestedName);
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
  if (existing === FeluqaIcon) return;
  if (existing)
    throw new Error(`Custom element collision: <${iconTagName}> is already registered.`);
  customElements.define(iconTagName, FeluqaIcon);
}
