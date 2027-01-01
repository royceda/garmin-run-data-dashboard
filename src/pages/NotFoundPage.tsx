import { Link } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Compass, Footprints } from 'lucide-react';
import { useI18n } from '../i18n';
import { usePageTitle } from '../lib/usePageTitle';

export function NotFoundPage() {
  const { t } = useI18n();
  usePageTitle(t('Page introuvable'));

  return (
    <div className="page notfound-page">
      <div className="notfound-card card">
        <div className="notfound-card__glow" aria-hidden="true" />
        <p className="notfound-card__code" aria-hidden="true">
          4<span>0</span>4
        </p>
        <p className="eyebrow eyebrow--accent">
          <Compass size={14} aria-hidden="true" /> {t('Hors trajectoire')}
        </p>
        <h1>{t('Ce kilomètre n’existe pas.')}</h1>
        <p className="notfound-card__text">
          {t('La page que vous cherchez a été déplacée, ou l’adresse contient une faute de frappe. Pas de panique : votre entraînement, lui, est bien là.')}
        </p>
        <div className="notfound-card__actions">
          <Link to="/" className="btn btn--primary">
            <ArrowLeft size={16} aria-hidden="true" /> {t('Retour au tableau de bord')}
          </Link>
          <Link to="/activities" className="btn btn--ghost">
            <Footprints size={16} aria-hidden="true" /> {t('Voir mes sorties')}
          </Link>
          <Link to="/calendar" className="btn btn--ghost">
            <CalendarDays size={16} aria-hidden="true" /> {t('Ouvrir le calendrier')}
          </Link>
        </div>
      </div>
    </div>
  );
}
