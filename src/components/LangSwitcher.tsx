import { Languages } from 'lucide-react';
import { LANGS, useI18n } from '../i18n';

interface LangSwitcherProps {
  /** Show the full language names (settings) instead of the compact FR/EN/ES codes (topbar). */
  full?: boolean;
}

export function LangSwitcher({ full = false }: LangSwitcherProps) {
  const { lang, setLang } = useI18n();
  return (
    <div
      className={`lang-switch ${full ? 'lang-switch--full' : ''}`}
      role="group"
      aria-label="Langue · Language · Idioma"
    >
      {full && <Languages size={16} aria-hidden="true" className="lang-switch__icon" />}
      {LANGS.map((item) => (
        <button
          key={item.code}
          type="button"
          className={`lang-switch__btn ${lang === item.code ? 'is-active' : ''}`}
          onClick={() => setLang(item.code)}
          aria-pressed={lang === item.code}
          title={item.label}
          lang={item.code}
        >
          {full ? item.label : item.short}
        </button>
      ))}
    </div>
  );
}
