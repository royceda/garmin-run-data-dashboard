import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { LANGS, getLanguage, setLanguage, tr, type Lang, type TranslationVars } from './core';
import { setDateLocale } from '../lib/dates';
import { setFormatLocale } from '../lib/format';

interface I18nValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string, vars?: TranslationVars) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => getLanguage());

  // Keep non-React formatters in sync before children render.
  setDateLocale(lang);
  setFormatLocale(lang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLanguage(next);
    setDateLocale(next);
    setFormatLocale(next);
    setLangState(next);
  }, []);

  const value = useMemo<I18nValue>(() => ({ lang, setLang, t: tr }), [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n doit être utilisé à l’intérieur de <I18nProvider>.');
  }
  return context;
}

export { LANGS, getLanguage, setLanguage, tr };
export type { Lang, TranslationVars };
