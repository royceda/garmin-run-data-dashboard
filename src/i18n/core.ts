import messages from './messages';

export type Lang = 'fr' | 'en' | 'es';

export interface TranslationVars {
  [name: string]: string | number;
}

export const LANGS: Array<{ code: Lang; label: string; short: string }> = [
  { code: 'fr', label: 'Français', short: 'FR' },
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'es', label: 'Español', short: 'ES' },
];

export const DEFAULT_LANG: Lang = 'fr';
export const LANG_STORAGE_KEY = 'stride.lang';

export function isLang(value: unknown): value is Lang {
  return value === 'fr' || value === 'en' || value === 'es';
}

function readInitialLang(): Lang {
  if (typeof window === 'undefined') return DEFAULT_LANG;
  try {
    const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
    return isLang(stored) ? stored : DEFAULT_LANG;
  } catch {
    return DEFAULT_LANG;
  }
}

let currentLang: Lang = readInitialLang();

export function getLanguage(): Lang {
  return currentLang;
}

export function setLanguage(lang: Lang): void {
  currentLang = lang;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Private browsing or full storage: the choice simply won't persist.
  }
}

function selectPlural(template: string, count: number | undefined): string {
  if (!template.includes('|')) return template;
  const [one, other] = template.split('|');
  return count != null && count > 1 ? (other ?? one) : one;
}

function interpolate(template: string, vars?: TranslationVars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

/**
 * Translate a French source string into the active language.
 * Keys are the exact French copy; plural forms use `singular|plural` in both
 * the source key and the translation, selected from `vars.count`.
 */
export function tr(key: string, vars?: TranslationVars): string {
  const template = currentLang === 'fr' ? key : messages[currentLang]?.[key] ?? key;
  const count = typeof vars?.count === 'number' ? vars.count : undefined;
  return interpolate(selectPlural(template, count), vars);
}

export type { TranslationVars as Vars };
