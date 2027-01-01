import { useI18n } from '../i18n';
import { Brand } from './Brand';

export function AppLoader() {
  const { t } = useI18n();

  return (
    <div className="app-loader" role="status" aria-live="polite">
      <div className="app-loader__orb app-loader__orb--one" aria-hidden="true" />
      <div className="app-loader__orb app-loader__orb--two" aria-hidden="true" />
      <div className="app-loader__content">
        <Brand markSize={52} />
        <p className="app-loader__text">{t('On prépare votre foulée…')}</p>
        <div className="app-loader__bar" aria-hidden="true">
          <span />
        </div>
      </div>
    </div>
  );
}
