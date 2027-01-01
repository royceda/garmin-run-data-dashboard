import { Link } from 'react-router-dom';
import { CalendarRange, FlaskConical, HeartPulse, LayoutGrid, Sparkles, Target } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useI18n } from '../i18n';
import { Modal } from './Modal';

const STEPS = [
  {
    icon: CalendarRange,
    title: 'Choisissez votre période',
    text: 'Basculez entre les vues Semaine, Mois et Année du tableau de bord, puis naviguez avec les flèches autour de la date. Le graphique de charge résume les deux derniers mois.',
  },
  {
    icon: HeartPulse,
    title: 'Ouvrez une sortie',
    text: 'Cliquez sur une carte, une ligne de la liste ou un jour du calendrier : vous y trouverez la FC, l’allure, le parcours, les splits et les zones cardiaques.',
  },
  {
    icon: LayoutGrid,
    title: 'Changez de point de vue',
    text: 'Le Tableau de bord synthétise (semaine, mois ou année), Mes sorties liste tout, le Calendrier montre le mois et Records affiche vos meilleures performances avec votre classement mondial estimé.',
  },
];

export function HelpModal() {
  const { helpOpen, closeHelp } = useApp();
  const { t } = useI18n();

  return (
    <Modal
      open={helpOpen}
      onClose={closeHelp}
      eyebrow={t('Guide de démarrage')}
      title={t('Stride en 3 étapes')}
      footer={
        <>
          <Link to="/settings" className="btn btn--ghost" onClick={closeHelp}>
            {t('Configurer Garmin')}
          </Link>
          <button type="button" className="btn btn--primary" onClick={closeHelp}>
            <Sparkles size={16} aria-hidden="true" />
            {t('C’est parti')}
          </button>
        </>
      }
    >
      <div className="help-steps">
        {STEPS.map((step, index) => {
          const Icon = step.icon;
          return (
            <div className="help-step" key={step.title}>
              <div className="help-step__number">{index + 1}</div>
              <div className="help-step__icon" aria-hidden="true">
                <Icon size={20} />
              </div>
              <div>
                <h3>{t(step.title)}</h3>
                <p>{t(step.text)}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="help-note">
        <FlaskConical size={18} aria-hidden="true" />
        <p>
          <strong>{t('Vous découvrez Stride ?')}</strong>{' '}
          {t('Sans clé API, l’application utilise des données de démonstration réalistes. Pour vos vraies sorties, créez une clé API personnelle dans Garmin Connect (Paramètres → Personal API Key), puis, dans le fichier')}{' '}
          <code>.env</code>, {t('renseignez la variable')}{' '}
          <code>GARMIN_PERSONAL_API_KEY</code>.{' '}
          {t('L’API Garmin Health (OAuth 1.0a) reste prise en charge en option. Tout est expliqué dans')}{' '}
          <Link to="/settings" onClick={closeHelp}>{t('Réglages')}</Link>.
        </p>
      </div>

      <div className="help-shortcuts">
        <span>
          <Target size={14} aria-hidden="true" /> {t('Astuce : l’objectif hebdomadaire se modifie depuis le tableau de bord.')}
        </span>
      </div>
    </Modal>
  );
}
