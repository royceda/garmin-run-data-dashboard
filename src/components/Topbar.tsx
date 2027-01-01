import { Link, useLocation } from 'react-router-dom';
import { CircleHelp, Menu, RefreshCw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatTime } from '../lib/dates';
import { useI18n } from '../i18n';
import { Brand } from './Brand';
import { LangSwitcher } from './LangSwitcher';

interface TopbarProps {
  onOpenMenu: () => void;
}

function labelForPath(pathname: string): string {
  if (pathname === '/') return 'Tableau de bord';
  if (pathname === '/activities') return 'Mes sorties';
  if (pathname.startsWith('/activities/')) return 'Analyse de sortie';
  if (pathname === '/calendar') return 'Calendrier';
  if (pathname === '/records') return 'Records personnels';
  if (pathname === '/settings') return 'Réglages';
  return 'Stride';
}

export function Topbar({ onOpenMenu }: TopbarProps) {
  const { source, refreshing, loading, refresh, lastSync, openHelp, modeMessage } = useApp();
  const { t } = useI18n();
  const location = useLocation();
  const label = t(labelForPath(location.pathname));
  const isLive = source === 'garmin';
  const busy = refreshing || loading;
  const modeLabel = t(isLive ? 'Garmin connecté' : 'Mode démonstration');

  return (
    <header className="topbar">
      <div className="topbar__left">
        <button type="button" className="icon-btn topbar__menu" onClick={onOpenMenu} aria-label={t('Ouvrir le menu')}>
          <Menu size={21} aria-hidden="true" />
        </button>
        <Link to="/" className="topbar__brand" aria-label={t('Stride — accueil')}>
          <Brand compact markSize={30} />
        </Link>
        <div className="topbar__breadcrumb" aria-label={t('Fil d’Ariane')}>
          <span className="topbar__root">Stride</span>
          <span className="topbar__slash" aria-hidden="true">
            /
          </span>
          <span className="topbar__current">{label}</span>
        </div>
      </div>

      <div className="topbar__right">
        <Link
          to="/settings"
          className={`mode-chip ${isLive ? 'mode-chip--live' : ''}`}
          title={modeMessage}
          aria-label={t('{mode} — gérer la connexion', { mode: modeLabel })}
        >
          <span className="mode-chip__dot" aria-hidden="true" />
          <span className="mode-chip__text">{t(isLive ? 'Garmin connecté' : 'Données de démo')}</span>
          <span className="mode-chip__short">{t(isLive ? 'Garmin' : 'Démo')}</span>
        </Link>

        {lastSync && (
          <span className="topbar__sync-time" title={t('Dernière synchronisation')}>
            {t('Maj {time}', { time: formatTime(lastSync) })}
          </span>
        )}

        <button
          type="button"
          className="btn btn--ghost btn--sm topbar__sync"
          onClick={() => void refresh()}
          disabled={busy}
          aria-label={t('Synchroniser les activités')}
        >
          <RefreshCw size={16} aria-hidden="true" className={busy ? 'spin' : ''} />
          <span className="topbar__sync-label">{busy ? t('Synchro…') : t('Synchroniser')}</span>
        </button>

        <LangSwitcher />

        <button type="button" className="icon-btn" onClick={openHelp} aria-label={t('Ouvrir l’aide et le guide de démarrage')}>
          <CircleHelp size={19} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
