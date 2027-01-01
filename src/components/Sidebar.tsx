import { useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  ArrowUpRight,
  CalendarDays,
  CircleHelp,
  FlaskConical,
  Footprints,
  LayoutDashboard,
  Radio,
  SlidersHorizontal,
  Trophy,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatTime } from '../lib/dates';
import { initialsFromName } from '../lib/format';
import { useI18n } from '../i18n';
import { Brand } from './Brand';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

const PRIMARY_LINKS = [
  { to: '/', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
  { to: '/activities', label: 'Mes sorties', icon: Footprints, end: false },
  { to: '/calendar', label: 'Calendrier', icon: CalendarDays, end: false },
  { to: '/records', label: 'Records', icon: Trophy, end: false },
];

export function Sidebar({ open, onClose }: SidebarProps) {
  const { source, lastSync, runnerName, openHelp, modeMessage } = useApp();
  const { t } = useI18n();

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  const isLive = source === 'garmin';

  return (
    <>
      <div
        className={`sidebar-backdrop ${open ? 'is-visible' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${open ? 'is-open' : ''}`} aria-label={t('Navigation principale')}>
        <div className="sidebar__brand">
          <Link to="/" className="sidebar__brand-link" aria-label={t('Stride — retour au tableau de bord')} onClick={onClose}>
            <Brand />
          </Link>
          <button type="button" className="icon-btn sidebar__close" onClick={onClose} aria-label={t('Fermer le menu')}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <nav className="sidebar__nav" aria-label={t('Sections')}>
          <p className="sidebar__label">{t('Espace coureur')}</p>
          <ul className="nav-list">
            {PRIMARY_LINKS.map((link) => {
              const Icon = link.icon;
              return (
                <li key={link.to}>
                  <NavLink
                    to={link.to}
                    end={link.end}
                    className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}
                    onClick={onClose}
                  >
                    <Icon size={19} aria-hidden="true" />
                    <span>{t(link.label)}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>

          <p className="sidebar__label sidebar__label--spaced">{t('Votre espace')}</p>
          <ul className="nav-list">
            <li>
              <NavLink
                to="/settings"
                className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}
                onClick={onClose}
              >
                <SlidersHorizontal size={19} aria-hidden="true" />
                <span>{t('Réglages')}</span>
              </NavLink>
            </li>
            <li>
              <button
                type="button"
                className="nav-link nav-link--button"
                onClick={() => {
                  onClose();
                  openHelp();
                }}
              >
                <CircleHelp size={19} aria-hidden="true" />
                <span>{t('Aide & démarrage')}</span>
              </button>
            </li>
          </ul>
        </nav>

        <div className="sidebar__footer">
          <div className={`mode-card ${isLive ? 'mode-card--live' : ''}`} title={modeMessage}>
            <div className="mode-card__icon" aria-hidden="true">
              {isLive ? <Radio size={17} /> : <FlaskConical size={17} />}
            </div>
            <div className="mode-card__text">
              <strong>{isLive ? t('Garmin connecté') : t('Mode démo')}</strong>
              <span>
                {isLive
                  ? t('Synchro {time}', { time: lastSync ? formatTime(lastSync) : '—' })
                  : t('Données de test réalistes')}
              </span>
            </div>
            <Link to="/settings" className="mode-card__link" aria-label={t('Gérer la connexion Garmin')} onClick={onClose}>
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <Link to="/settings" className="profile-card" onClick={onClose}>
            <span className="avatar" aria-hidden="true">
              {initialsFromName(runnerName)}
            </span>
            <span className="profile-card__text">
              <strong>{runnerName}</strong>
              <span>{t('Coureur · {mode}', { mode: isLive ? 'Garmin' : t('Démo') })}</span>
            </span>
            <ArrowUpRight size={16} aria-hidden="true" className="profile-card__arrow" />
          </Link>
        </div>
      </aside>
    </>
  );
}
