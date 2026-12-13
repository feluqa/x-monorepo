type Message = string | Record<string, string>;
type Catalog = Record<string, Message>;
const catalogs = new Map<string, Catalog>();
let activeLocale: string | undefined;

export function registerCatalog(locale: string, messages: Catalog): void { catalogs.set(locale.toLowerCase(), messages); }
export function setLocale(locale?: string, root: ParentNode = document): void { activeLocale = locale?.toLowerCase(); refresh(root); }
function lookup(locale: string, key: string): Message | undefined {
  return catalogs.get(locale)?.[key] ?? catalogs.get(locale.split('-')[0])?.[key];
}
export function initI18n(root: ParentNode = document, locale?: string): void { activeLocale = (locale ?? document.documentElement.lang ?? 'en').toLowerCase(); refresh(root); }
function refresh(root: ParentNode): void {
  const locale = activeLocale ?? (document.documentElement.lang || 'en').toLowerCase();
  for (const el of root.querySelectorAll<HTMLElement>('[data-feluqa-i18n-key]')) {
    const key = el.dataset.feluqaI18nKey!; let msg = lookup(locale,key);
    if (!msg) continue;
    if (typeof msg !== 'string') {
      const raw = el.dataset.feluqaI18nCount; const count = raw === undefined ? NaN : Number(raw);
      const category = Number.isFinite(count) ? new Intl.PluralRules(locale).select(count) : 'other';
      msg = msg[category] ?? msg.other ?? '';
      msg = msg.replace(/\{count\}/g, String(count));
    }
    el.textContent = msg;
  }
}
