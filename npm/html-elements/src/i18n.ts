export type TranslationMessage = string | Readonly<Record<string, string>>;
export type TranslationCatalog = Readonly<Record<string, TranslationMessage>>;
export type InterpolationValue = string | number | boolean;
export type InterpolationValues = Readonly<Record<string, InterpolationValue>>;

const inlineDictionaryLimitBytes = 4 * 1024;
const sourceMessages = new WeakMap<HTMLElement, string>();
const catalogs = new Map<string, TranslationCatalog>();
let activeLocale: string | undefined;

function normalizeLocale(locale: string): string {
  try {
    return Intl.getCanonicalLocales(locale.trim())[0]?.toLowerCase() ?? 'en';
  } catch {
    return 'en';
  }
}

function dispatchI18nError(root: ParentNode & EventTarget, reason: string, key?: string): void {
  root.dispatchEvent(
    new CustomEvent('feluqa:i18n-error', {
      bubbles: true,
      detail: { reason, key },
    }),
  );
}

function localeMessage(locale: string, key: string): TranslationMessage | undefined {
  const exactCatalog = catalogs.get(locale);
  if (exactCatalog && Object.hasOwn(exactCatalog, key)) return exactCatalog[key];

  const baseLocale = locale.split('-')[0] ?? locale;
  const baseCatalog = catalogs.get(baseLocale);
  return baseCatalog && Object.hasOwn(baseCatalog, key) ? baseCatalog[key] : undefined;
}

function parseInterpolationValues(
  element: HTMLElement,
  root: ParentNode & EventTarget,
  key: string,
): Record<string, InterpolationValue> | undefined {
  const serialized = element.dataset['feluqaI18nValues'];
  if (!serialized) return {};

  // Step 1: enforce the UTF-8 size limit before parsing untrusted JSON.
  if (new TextEncoder().encode(serialized).byteLength > inlineDictionaryLimitBytes) {
    dispatchI18nError(root, 'dictionary-too-large', key);
    return undefined;
  }

  // Step 2: accept only plain scalar values with safe, explicit keys.
  try {
    const parsed: unknown = JSON.parse(serialized);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed))
      throw new TypeError();

    const values: Record<string, InterpolationValue> = {};
    for (const [name, value] of Object.entries(parsed)) {
      if (
        !/^[A-Za-z_$][\w$]*$/.test(name) ||
        ['__proto__', 'constructor', 'prototype'].includes(name)
      )
        throw new TypeError();
      if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean')
        throw new TypeError();
      if (typeof value === 'number' && !Number.isFinite(value)) throw new TypeError();
      values[name] = value;
    }
    return values;
  } catch {
    dispatchI18nError(root, 'invalid-dictionary', key);
    return undefined;
  }
}

function interpolate(message: string, values: InterpolationValues): string {
  return message.replace(/\{([A-Za-z_$][\w$]*)\}/g, (placeholder, name: string) => {
    const value = values[name];
    return value === undefined ? placeholder : String(value);
  });
}

function translateElement(
  element: HTMLElement,
  locale: string,
  root: ParentNode & EventTarget,
): void {
  const key = element.dataset['feluqaI18nKey'];
  if (!key) return;

  if (!sourceMessages.has(element)) sourceMessages.set(element, element.textContent ?? '');
  const sourceText = sourceMessages.get(element) ?? '';
  const message = localeMessage(locale, key);
  if (message === undefined) {
    element.textContent = sourceText;
    return;
  }

  // Step 1: choose the locale's plural form when the catalog provides variants.
  let translated: string;
  const rawCount = element.dataset['feluqaI18nCount'];
  if (typeof message !== 'string') {
    const count = rawCount === undefined ? Number.NaN : Number(rawCount);
    if (!Number.isFinite(count)) {
      dispatchI18nError(root, 'invalid-count', key);
      element.textContent = sourceText;
      return;
    }
    const category = new Intl.PluralRules(locale).select(count);
    translated = message[category] ?? message['other'] ?? sourceText;
  } else {
    translated = message;
  }

  // Step 2: format count and named values as text, never as markup.
  const values = parseInterpolationValues(element, root, key);
  if (!values) {
    element.textContent = sourceText;
    return;
  }
  if (rawCount !== undefined && Number.isFinite(Number(rawCount))) {
    values['count'] = new Intl.NumberFormat(locale).format(Number(rawCount));
  }
  element.textContent = interpolate(translated, values);
}

function refresh(root: ParentNode & EventTarget, locale: string): void {
  const elements = Array.from(root.querySelectorAll<HTMLElement>('[data-feluqa-i18n-key]'));
  for (const element of elements) translateElement(element, locale, root);
}

export function registerCatalog(locale: string, messages: TranslationCatalog): void {
  if (typeof messages !== 'object' || messages === null || Array.isArray(messages)) {
    throw new TypeError('Localization catalog must be a message object.');
  }

  const validatedCatalog: Record<string, TranslationMessage> = Object.create(null) as Record<
    string,
    TranslationMessage
  >;
  for (const [key, message] of Object.entries(messages)) {
    if (
      typeof message !== 'string' &&
      (typeof message !== 'object' ||
        message === null ||
        Array.isArray(message) ||
        !Object.values(message).every((part) => typeof part === 'string'))
    ) {
      throw new TypeError(`Localization message "${key}" has an unsupported value.`);
    }
    validatedCatalog[key] = message;
  }
  catalogs.set(normalizeLocale(locale), validatedCatalog);
}

export async function loadCatalog(locale: string, url: string): Promise<void> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Unable to load localization catalog (${response.status}).`);
  const serialized = await response.text();
  if (new TextEncoder().encode(serialized).byteLength > 1024 * 1024) {
    throw new Error('Localization catalog exceeds the 1 MiB loading limit.');
  }

  const parsed: unknown = JSON.parse(serialized);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new TypeError('Localization catalog must be a message object.');
  }
  const messages: Record<string, TranslationMessage> = Object.create(null) as Record<
    string,
    TranslationMessage
  >;
  for (const [key, value] of Object.entries(parsed)) {
    if (typeof value === 'string') messages[key] = value;
    else if (
      typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value) &&
      Object.values(value).every((part) => typeof part === 'string')
    ) {
      messages[key] = value as Readonly<Record<string, string>>;
    } else {
      throw new TypeError(`Localization message "${key}" has an unsupported value.`);
    }
  }
  registerCatalog(locale, messages);
}

export function setLocale(locale: string, root: ParentNode & EventTarget = document): void {
  activeLocale = normalizeLocale(locale);
  refresh(root, activeLocale);
}

export function initI18n(root: ParentNode & EventTarget = document, locale?: string): void {
  const requestedLocale = locale ?? document.documentElement.lang ?? 'en';
  activeLocale = normalizeLocale(requestedLocale || 'en');
  refresh(root, activeLocale);
}

export function formatNumber(
  value: number,
  locale = activeLocale ?? 'en',
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(locale, options).format(value);
}

export function formatDate(
  value: Date | number | string,
  locale = activeLocale ?? 'en',
  options?: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat(locale, options).format(
    value instanceof Date ? value : new Date(value),
  );
}

export function formatCurrency(
  value: number,
  currency: string,
  locale = activeLocale ?? 'en',
  options: Omit<Intl.NumberFormatOptions, 'style' | 'currency'> = {},
): string {
  return new Intl.NumberFormat(locale, { ...options, style: 'currency', currency }).format(value);
}
