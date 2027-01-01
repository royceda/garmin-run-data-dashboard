import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Download,
  FlaskConical,
  Info,
  KeyRound,
  Languages,
  Lightbulb,
  Minus,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Save,
  Server,
  SlidersHorizontal,
  Sparkles,
  Target,
  Terminal,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useApp, type DataModeReason } from '../context/AppContext';
import { formatShortDate, formatTime, getWeekStart, toISODate } from '../lib/dates';
import { clamp, formatKm } from '../lib/format';
import { MAX_WEEKLY_GOAL, MIN_WEEKLY_GOAL, RUN_TYPES } from '../lib/runMeta';
import { usePageTitle } from '../lib/usePageTitle';
import { summarizeWeek } from '../lib/stats';
import { GoalRing } from '../components/GoalRing';
import { LangSwitcher } from '../components/LangSwitcher';
import { fetchUserProfile } from '../lib/api';
import { useI18n } from '../i18n';

const REASON_KEYS: Record<DataModeReason, string> = {
  loading: 'Chargement en cours',
  live: 'Connecté à Garmin Health API (OAuth 1.0a)',
  'demo-no-keys': 'Aucune clé Garmin configurée',
  'demo-forced': 'Mode démo activé manuellement',
  'demo-no-activities': 'Aucune activité Garmin renvoyée sur la période',
  'demo-api-error': 'La synchronisation Garmin a échoué',
  'demo-auth-error': 'Clé API refusée par Garmin (401)',
  'demo-server-offline': 'Serveur API local injoignable',
  'demo-server-error': 'Clés refusées par le serveur',
};

const PERSONAL_LIVE_REASON = 'Connecté à Garmin Connect (clé API personnelle)';

type EnvVarKind = 'personal' | 'alias' | 'health';

const ENV_VARS: ReadonlyArray<{ name: string; kind: EnvVarKind; role: string }> = [
  {
    name: 'GARMIN_PERSONAL_API_KEY',
    kind: 'personal',
    role: 'Clé API personnelle Garmin Connect (recommandée, affichée une seule fois à la création).',
  },
  {
    name: 'GARMIN_API_KEY',
    kind: 'alias',
    role: 'Alias accepté pour GARMIN_PERSONAL_API_KEY.',
  },
  {
    name: 'GARMIN_CLIENT_ID',
    kind: 'health',
    role: 'Consumer key de votre application Garmin Connect Developer Program.',
  },
  {
    name: 'GARMIN_CLIENT_SECRET',
    kind: 'health',
    role: 'Consumer secret associé à la clé ci-dessus.',
  },
  {
    name: 'GARMIN_ACCESS_TOKEN',
    kind: 'health',
    role: 'Token OAuth 1.0a de l’utilisateur Garmin (obtenu via le flux d’autorisation).',
  },
  {
    name: 'GARMIN_ACCESS_TOKEN_SECRET',
    kind: 'health',
    role: 'Secret du token utilisateur, conservé uniquement côté serveur.',
  },
];

const ENV_LINES = [
  '# Fichier .env à la racine du projet',
  '# Recommandé : clé API personnelle Garmin Connect',
  'GARMIN_PERSONAL_API_KEY=votre_cle_api_personnelle',
  '',
  '# Options utiles',
  'GARMIN_DAYS=90          # fenêtre analysée (1 à 365 jours)',
  'GARMIN_MAX_HR=190       # FC max pour le calcul des zones',
  'GARMIN_MAX_ACTIVITIES=80 # nombre maximal de sorties récupérées',
  'GARMIN_DETAIL_LIMIT=40  # nombre maximal de sorties avec détails',
  '# GARMIN_DEMO=1         # force le mode démo même avec une clé',
  '# API_PORT=8787         # port du serveur Express',
  '',
  '# Alternative héritée : OAuth 1.0a (Garmin Health API)',
  '# GARMIN_CLIENT_ID=votre_consumer_key',
  '# GARMIN_CLIENT_SECRET=votre_consumer_secret',
  '# GARMIN_ACCESS_TOKEN=votre_access_token',
  '# GARMIN_ACCESS_TOKEN_SECRET=votre_access_token_secret',
] as const;

const GUIDE_STEPS = [
  {
    title: 'Créer une clé API personnelle dans Garmin Connect',
    text: 'Connectez-vous à Garmin Connect sur le web, ouvrez Profile & Account / Settings (Paramètres) puis Personal API Key. Générez une clé — elle n’est affichée qu’une seule fois — avec une durée de validité de 30, 90, 180 ou 365 jours.',
  },
  {
    title: 'Renseigner la clé dans le fichier .env',
    text: 'Copiez .env.example en .env à la racine du projet et collez votre clé dans GARMIN_PERSONAL_API_KEY (l’alias GARMIN_API_KEY est aussi accepté). Cette valeur reste sur votre ordinateur et n’est jamais envoyée au navigateur.',
  },
  {
    title: 'Relancer le serveur puis synchroniser',
    text: 'Redémarrez « npm run dev » (ou « npm start » après « npm run build »). Le serveur échange la clé contre un jeton Bearer valable 24 h, mis en cache en mémoire et renouvelé automatiquement. Le bandeau passe en « Garmin connecté » et le bouton Synchroniser interroge l’API.',
  },
  {
    title: 'Anticiper l’expiration',
    text: 'La clé personnelle expire au bout de 30, 90, 180 ou 365 jours selon la durée choisie à sa création. En cas de clé ou de jeton expirés, générez une nouvelle clé dans Garmin Connect puis remplacez-la dans .env avant de redémarrer le serveur. Sans données ou en cas d’erreur, le mode démo reprend automatiquement.',
  },
];

const FAQ_ITEMS = [
  {
    question: 'Pourquoi mes sorties Garmin n’apparaissent-elles pas ?',
    answer:
      'Stride interroge la Garmin Connect Personal API sur la fenêtre définie par GARMIN_DAYS (90 jours par défaut). Si la clé personnelle a expiré ou été révoquée, si l’accès à l’API est indisponible ou si aucune course n’a été enregistrée sur la période, l’application bascule sur les données de démo. Les messages détaillés s’affichent dans la carte « Connexion Garmin » ci-dessus.',
  },
  {
    question: 'Quelles données Garmin sont disponibles ?',
    answer:
      'Stride récupère les activités de course, leurs résumés et, selon la disponibilité de l’API, les détails utiles (fréquence cardiaque, allure, dénivelé, tracé GPS, splits). L’accès aux données dépend de la disponibilité de la Garmin Connect Personal API : le tracé GPS et les splits peuvent être partiels, et Garmin n’expose ni le matériel, ni le VO2 max, ni les records personnels via cette API.',
  },
  {
    question: 'Où sont stockées mes données et mes préférences ?',
    answer:
      'Les clés Garmin restent dans le fichier .env, lu uniquement par le serveur Express. Le navigateur ne stocke que des préférences locales (objectif hebdomadaire, prénom, favoris, vue des sorties) et jamais aucun secret. Les activités Garmin sont mises en cache cinq minutes en mémoire côté serveur.',
  },
  {
    question: 'Le mode démo est-il réaliste ?',
    answer:
      'Oui : 12 semaines de sorties sont générées de façon déterministe autour de la date du jour, avec traces GPS parisiennes, profils d’allure, zones cardiaques, splits, météo et notes. Vous pouvez ainsi tester toutes les vues sans aucune clé.',
  },
  {
    question: 'Comment sont calculées les zones cardiaques ?',
    answer:
      'Les zones suivent un modèle simple en pourcentage de la FC max de référence (GARMIN_MAX_HR, 190 bpm par défaut) : 50–60 %, 60–70 %, 70–80 %, 80–90 % puis 90–100 %. Pour un cardio plus précis, ajustez GARMIN_MAX_HR à votre valeur réelle.',
  },
];

function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function GoalEditor() {
  const { t } = useI18n();
  const { goalKm, setGoalKm, notify } = useApp();
  const [draft, setDraft] = useState(goalKm);

  useEffect(() => {
    setDraft(goalKm);
  }, [goalKm]);

  const sliderMin = 10;
  const sliderMax = 80;
  const sliderValue = clamp(draft, sliderMin, sliderMax);
  const fillPercent = ((sliderValue - sliderMin) / (sliderMax - sliderMin)) * 100;
  const dirty = draft !== goalKm;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setGoalKm(draft);
    notify(t('Objectif hebdomadaire enregistré : {draft} km', { draft }), 'success');
  };

  return (
    <form className="settings-card card" onSubmit={handleSubmit}>
      <header className="settings-card__head">
        <span className="settings-card__icon settings-card__icon--lime" aria-hidden="true">
          <Target size={19} />
        </span>
        <div>
          <h2>{t('Objectif hebdomadaire')}</h2>
          <p>{t('Choisissez un cap réaliste : il sert de repère sur le tableau de bord et le graphique de charge.')}</p>
        </div>
      </header>

      <div className="goal-editor">
        <div className="goal-stepper">
          <button
            type="button"
            className="goal-stepper__btn"
            onClick={() => setDraft((value) => clamp(value - 5, MIN_WEEKLY_GOAL, MAX_WEEKLY_GOAL))}
            aria-label={t('Diminuer l’objectif de 5 kilomètres')}
          >
            <Minus size={19} aria-hidden="true" />
          </button>
          <div className="goal-stepper__value">
            <input
              type="number"
              inputMode="numeric"
              min={MIN_WEEKLY_GOAL}
              max={MAX_WEEKLY_GOAL}
              step={1}
              value={draft}
              onChange={(event) => {
                const next = event.target.valueAsNumber;
                if (Number.isFinite(next)) {
                  setDraft(clamp(Math.round(next), MIN_WEEKLY_GOAL, MAX_WEEKLY_GOAL));
                }
              }}
              aria-label={t('Objectif hebdomadaire en kilomètres')}
            />
            <span>{t('km / semaine')}</span>
          </div>
          <button
            type="button"
            className="goal-stepper__btn"
            onClick={() => setDraft((value) => clamp(value + 5, MIN_WEEKLY_GOAL, MAX_WEEKLY_GOAL))}
            aria-label={t('Augmenter l’objectif de 5 kilomètres')}
          >
            <Plus size={19} aria-hidden="true" />
          </button>
        </div>

        <div className="goal-slider">
          <input
            type="range"
            min={sliderMin}
            max={sliderMax}
            step={5}
            value={sliderValue}
            onChange={(event) => setDraft(Number(event.target.value))}
            style={{ ['--fill' as string]: `${fillPercent}%` }}
            aria-label={t('Curseur de l’objectif hebdomadaire')}
          />
          <div className="goal-slider__scale" aria-hidden="true">
            <span>{sliderMin} km</span>
            <span>{sliderMax} km</span>
          </div>
        </div>

        <div className="goal-presets" role="group" aria-label={t('Objectifs rapides')}>
          {[30, 40, 50, 60].map((preset) => (
            <button
              key={preset}
              type="button"
              className={`chip ${draft === preset ? 'is-active' : ''}`}
              onClick={() => setDraft(preset)}
              aria-pressed={draft === preset}
            >
              {preset} km
            </button>
          ))}
        </div>

        <div className="settings-card__actions">
          {dirty && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setDraft(goalKm)}>
              {t('Annuler')}
            </button>
          )}
          <button type="submit" className="btn btn--primary btn--sm" disabled={!dirty}>
            <Save size={15} aria-hidden="true" />
            {dirty ? t('Enregistrer l’objectif') : t('Objectif enregistré')}
          </button>
        </div>
      </div>
    </form>
  );
}

function ProfileEditor() {
  const { t } = useI18n();
  const { runnerName, setRunnerName, notify, source, apiReachable, apiStatus } = useApp();
  const [draft, setDraft] = useState(runnerName);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    setDraft(runnerName);
  }, [runnerName]);

  const trimmed = draft.trim();
  const dirty = trimmed.length > 0 && trimmed !== runnerName;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!trimmed) return;
    setRunnerName(trimmed);
    notify(t('Bonjour {name} ! Votre prénom est enregistré.', { name: trimmed.split(/\s+/)[0] }), 'success');
  };

  const handleSyncFromGarmin = async () => {
    if (!source || !apiReachable || syncing) return;
    setSyncing(true);
    try {
      const profile = await fetchUserProfile();
      if (profile?.displayName) {
        const firstName = profile.firstName || profile.displayName.split(/\s+/)[0];
        setDraft(firstName);
        setRunnerName(firstName);
        notify(t('Prénom synchronisé depuis Garmin : {name}', { name: firstName }), 'success');
      } else {
        notify(t('Impossible de récupérer le profil depuis Garmin.'), 'warning');
      }
    } catch {
      notify(t('Échec de la synchronisation du profil.'), 'warning');
    } finally {
      setSyncing(false);
    }
  };

  const canSync = source && apiReachable && !syncing;

  return (
    <form className="settings-card card" onSubmit={handleSubmit}>
      <header className="settings-card__head">
        <span className="settings-card__icon settings-card__icon--blue" aria-hidden="true">
          <User size={19} />
        </span>
        <div>
          <h2>{t('Votre profil')}</h2>
          <p>{t('Le prénom affiché dans l’accueil, la barre latérale et les messages.')}</p>
        </div>
      </header>

      <label className="field-label" htmlFor="runner-name">
        {t('Prénom ou pseudo')}
      </label>
      <div className="inline-field">
        <input
          id="runner-name"
          type="text"
          className="text-input"
          value={draft}
          maxLength={40}
          placeholder={t('Ex. Alex')}
          onChange={(event) => setDraft(event.target.value)}
          autoComplete="given-name"
        />
        <button type="submit" className="btn btn--primary btn--sm" disabled={!dirty}>
          <Save size={15} aria-hidden="true" />
          {t('Enregistrer')}
        </button>
      </div>

      {canSync && (
        <button
          type="button"
          className="btn btn--ghost btn--sm settings-sync-btn"
          onClick={handleSyncFromGarmin}
          disabled={syncing}
          aria-busy={syncing}
        >
          {syncing ? (
            <>
              <span className="spinner" aria-hidden="true" />
              {t('Synchronisation…')}
            </>
          ) : (
            <>
              <RefreshCw size={15} aria-hidden="true" />
              {t('Synchroniser depuis Garmin')}
            </>
          )}
        </button>
      )}

      <p className="field-hint">
        {trimmed.length === 0
          ? t('Le prénom ne peut pas être vide.')
          : t('40 caractères maximum. Cette information reste sur cet appareil.')}
        {canSync && ` ${t('Ou cliquez sur "Synchroniser depuis Garmin" pour importer votre prénom.')}`}
      </p>
    </form>
  );
}

export function SettingsPage() {
  const { lang, t } = useI18n();
  usePageTitle(t('Réglages'));
  const {
    activities,
    source,
    refreshing,
    refresh,
    lastSync,
    apiStatus,
    apiReachable,
    modeReason,
    modeMessage,
    forceDemo,
    setForceDemo,
    notify,
    resetPreferences,
    onboardingDismissed,
    restoreOnboarding,
    goalKm,
    runnerName,
  } = useApp();

  const [confirmReset, setConfirmReset] = useState(false);
  const [copied, setCopied] = useState<'env' | null>(null);

  const isLive = source === 'garmin';
  const authMode = apiStatus?.authMode ?? 'none';
  const missing = apiStatus?.missing ?? [];

  const weekStats = useMemo(() => {
    const today = new Date();
    const week = summarizeWeek(activities, getWeekStart(today));
    return { ...week, remaining: Math.max(0, goalKm - week.distanceKm) };
  }, [activities, goalKm, lang]);

  const envSnippet = ENV_LINES.map((line) => t(line)).join('\n');

  const liveSourceLabel =
    authMode === 'personal' ? t('Garmin Connect (clé API personnelle)') : t('Garmin Health API');
  const sourceLabel = isLive
    ? liveSourceLabel
    : t('Générateur de démo local');
  const reasonLabel =
    modeReason === 'live' && authMode === 'personal'
      ? t(PERSONAL_LIVE_REASON)
      : t(REASON_KEYS[modeReason]);
  const authRejected =
    !isLive &&
    authMode === 'personal' &&
    (modeReason === 'demo-auth-error' || apiStatus?.lastError?.code === 'garmin_auth_failed');
  const keyFormatWarning = authMode === 'personal' && apiStatus?.keyFormatOk === false;

  const handleCopyEnv = async () => {
    try {
      await navigator.clipboard.writeText(envSnippet);
      setCopied('env');
      notify(t('Exemple de fichier .env copié dans le presse-papiers.'), 'success');
      window.setTimeout(() => setCopied(null), 2200);
    } catch {
      notify(t('Copie impossible dans ce navigateur : sélectionnez le texte manuellement.'), 'warning');
    }
  };

  const handleExport = () => {
    const payload = {
      app: 'Stride',
      version: 1,
      exportedAt: new Date().toISOString(),
      source,
      profile: { name: runnerName, weeklyGoalKm: goalKm },
      activities,
    };
    downloadFile(`stride-export-${toISODate(new Date())}.json`, JSON.stringify(payload, null, 2), 'application/json');
    notify(
      t('{count} sortie exportée en JSON.|{count} sorties exportées en JSON.', { count: activities.length }),
      'success',
    );
  };

  const handleReset = () => {
    resetPreferences();
    setConfirmReset(false);
    notify(t('Préférences réinitialisées : objectif, profil, favoris et tutoriel.'), 'success');
  };

  const handleRestoreOnboarding = () => {
    restoreOnboarding();
    notify(t('Le message de bienvenue réapparaîtra sur le tableau de bord.'), 'success');
  };

  const handleToggleDemo = () => {
    const next = !forceDemo;
    setForceDemo(next);
    notify(
      next
        ? t('Mode démo forcé : les données de test seront utilisées même si Garmin est configuré.')
        : t('Mode démo désactivé : Stride utilise Garmin dès que les clés sont actives.'),
      'info',
    );
  };

  const handleRefresh = () => {
    void refresh();
  };

  return (
    <div className="page settings-page">
      <header className="page-head settings-head">
        <div>
          <p className="eyebrow eyebrow--accent">
            <span className="pulse-dot" aria-hidden="true" />
            {t('Centre de contrôle')}
          </p>
          <h1 className="page-title">
            {t('Réglages &')} <span className="text-gradient">{t('connexion Garmin.')}</span>
          </h1>
          <p className="page-subtitle">
            {t(
              'Un seul endroit pour comprendre d’où viennent vos données, ajuster votre objectif et personnaliser Stride. Rien de compliqué.',
            )}
          </p>
        </div>
        <div className="page-head__actions">
          <Link to="/" className="btn btn--ghost">
            <Sparkles size={16} aria-hidden="true" /> {t('Retour au tableau de bord')}
          </Link>
        </div>
      </header>

      <section
        className={`connection-card card ${isLive ? 'connection-card--live' : ''}`}
        aria-label={t('État de la connexion Garmin')}
      >
        <div className="connection-card__glow" aria-hidden="true" />
        <div className="connection-card__main">
          <div className="connection-card__status">
            <span className={`connection-card__icon ${isLive ? 'is-live' : ''}`} aria-hidden="true">
              {isLive ? <Radio size={24} /> : <FlaskConical size={24} />}
            </span>
            <div>
              <span className={`mode-pill ${isLive ? 'mode-pill--live' : ''}`}>
                <span className="mode-pill__dot" aria-hidden="true" />
                {isLive ? t('Garmin connecté') : t('Mode démonstration')}
              </span>
              <h2>
                {isLive
                  ? authMode === 'personal'
                    ? t('Vos activités proviennent de Garmin Connect (clé API personnelle).')
                    : t('Vos activités proviennent de Garmin Health API.')
                  : t('Stride fonctionne avec des données de démonstration réalistes.')}
              </h2>
              <p>{modeMessage}</p>
            </div>
          </div>

          <dl className="connection-meta">
            <div>
              <dt>{t('Source active')}</dt>
              <dd>
                {sourceLabel} ·{' '}
                {t('{count} sortie|{count} sorties', { count: activities.length })}
              </dd>
            </div>
            <div>
              <dt>{t('Raison')}</dt>
              <dd>{reasonLabel}</dd>
            </div>
            <div>
              <dt>{t('Dernière synchronisation')}</dt>
              <dd>
                {lastSync
                  ? t('{date} à {time}', {
                      date: formatShortDate(lastSync),
                      time: formatTime(lastSync),
                    })
                  : '—'}
              </dd>
            </div>
            <div>
              <dt>{t('Serveur API local')}</dt>
              <dd>
                {apiReachable == null
                  ? t('Vérification…')
                  : apiReachable
                    ? t('Joignable (/api/status)')
                    : t('Injoignable')}
              </dd>
            </div>
            {apiStatus?.message && (
              <div>
                <dt>{t('Message du serveur')}</dt>
                <dd>{t(apiStatus.message)}</dd>
              </div>
            )}
          </dl>

          <div className="connection-actions">
            <button type="button" className="btn btn--primary" onClick={handleRefresh} disabled={refreshing}>
              <RefreshCw size={16} aria-hidden="true" className={refreshing ? 'spin' : ''} />
              {refreshing ? t('Synchronisation…') : t('Synchroniser maintenant')}
            </button>
            {!isLive && apiReachable === false && (
              <span className="inline-note inline-note--warn">
                <AlertTriangle size={15} aria-hidden="true" />{' '}
                {t('Lancez « npm run dev » pour démarrer le serveur API et activer Garmin.')}
              </span>
            )}
            {authRejected && (
              <span className="inline-note inline-note--warn" role="alert">
                <AlertTriangle size={15} aria-hidden="true" />{' '}
                {t(
                  'Garmin a refusé la clé API personnelle (HTTP 401). Elle est peut-être expirée, révoquée, mal copiée ou Garmin rencontre un problème temporaire : générez une nouvelle clé dans Garmin Connect → Réglages → Personal API Key, remplacez-la dans .env puis relancez le serveur.',
                )}
              </span>
            )}
            {isLive && (
              <span className="inline-note inline-note--live">
                <CheckCircle2 size={15} aria-hidden="true" />{' '}
                {t('Les secrets restent côté serveur, jamais dans le navigateur.')}
              </span>
            )}
          </div>
        </div>

        <div className="connection-card__side">
          <div className="env-status">
            <p className="env-status__title">
              <KeyRound size={15} aria-hidden="true" /> {t('Clés attendues dans .env')}
            </p>
            <ul>
              {ENV_VARS.map((item) => {
                const isPresent =
                  item.kind === 'personal'
                    ? authMode === 'personal'
                    : item.kind === 'health'
                      ? authMode === 'health'
                      : false;
                const isMissing =
                  item.kind === 'personal' && apiStatus != null && missing.includes(item.name);
                return (
                  <li key={item.name} className={isPresent ? 'is-ok' : isMissing ? 'is-missing' : ''}>
                    <span className="env-status__marker" aria-hidden="true">
                      {isPresent ? <Check size={13} /> : isMissing ? <X size={13} /> : <span>·</span>}
                    </span>
                    <div>
                      <code>{item.name}</code>
                      <small>{isPresent ? t('Détectée par le serveur') : t(item.role)}</small>
                    </div>
                  </li>
                );
              })}
            </ul>
            {authMode === 'personal' && keyFormatWarning && (
              <p className="env-status__foot env-status__foot--warn">
                <AlertTriangle size={14} aria-hidden="true" />{' '}
                {t(
                  'La clé détectée ne ressemble pas à une clé API personnelle Garmin (format attendu : elle commence par GCDC_ et ne contient ni espaces ni guillemets). Copiez-la depuis Garmin Connect → Réglages → Personal API Key.',
                )}
              </p>
            )}
            {authMode === 'personal' && (
              <p className="env-status__foot">
                <CheckCircle2 size={14} aria-hidden="true" />{' '}
                {t('Clé API personnelle détectée. Vous pouvez forcer le mode démo ci-dessous à tout moment.')}
              </p>
            )}
            {authMode === 'health' && (
              <p className="env-status__foot">
                <CheckCircle2 size={14} aria-hidden="true" />{' '}
                {t(
                  'Les quatre clés OAuth 1.0a sont détectées. Vous pouvez forcer le mode démo ci-dessous à tout moment.',
                )}
              </p>
            )}
            {apiStatus?.configured && authMode !== 'personal' && authMode !== 'health' && (
              <p className="env-status__foot">
                <CheckCircle2 size={14} aria-hidden="true" />{' '}
                {t('Clés Garmin détectées. Vous pouvez forcer le mode démo ci-dessous à tout moment.')}
              </p>
            )}
            {!apiStatus?.configured && apiReachable !== false && (
              <p className="env-status__foot env-status__foot--muted">
                <Info size={14} aria-hidden="true" />{' '}
                {t('Tant qu’aucune clé n’est détectée, le mode démo prend le relais sans rien casser.')}
              </p>
            )}
          </div>

          <div className={`toggle-row ${forceDemo ? 'is-on' : ''}`}>
            <div>
              <strong>{t('Forcer le mode démo')}</strong>
              <span>
                {t(
                  'Utile pour présenter Stride ou tester l’interface sans consommer l’API Garmin, même avec des clés valides.',
                )}
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={forceDemo}
              aria-label={t('Forcer le mode démo')}
              className={`switch ${forceDemo ? 'is-on' : ''}`}
              onClick={handleToggleDemo}
            >
              <span className="switch__thumb" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      <div className="settings-grid">
        <div className="settings-col">
          <GoalEditor />
          <ProfileEditor />

          <section className="settings-card card" aria-label={t('Langue de l’interface')}>
            <header className="settings-card__head">
              <span className="settings-card__icon settings-card__icon--lime" aria-hidden="true">
                <Languages size={19} />
              </span>
              <div>
                <h2>{t('Langue de l’interface')}</h2>
                <p>{t('Choisissez la langue des textes, des dates et des unités affichés dans Stride.')}</p>
              </div>
            </header>
            <LangSwitcher full />
          </section>

          <section className="settings-card card" aria-label={t('Données et préférences')}>
            <header className="settings-card__head">
              <span className="settings-card__icon settings-card__icon--violet" aria-hidden="true">
                <Database size={19} />
              </span>
              <div>
                <h2>{t('Vos données & préférences')}</h2>
                <p>{t('Exportez vos sorties ou repartez d’une base propre, sans toucher au fichier .env.')}</p>
              </div>
            </header>

            <div className="data-summary">
              <div>
                <span>{t('Sorties chargées')}</span>
                <strong>{activities.length}</strong>
              </div>
              <div>
                <span>{t('Cette semaine')}</span>
                <strong>
                  {formatKm(weekStats.distanceKm)} / {goalKm} km
                </strong>
              </div>
              <div>
                <span>{t('Objectif restant')}</span>
                <strong>{formatKm(weekStats.remaining)} km</strong>
              </div>
            </div>

            <div className="settings-rows">
              <div className="settings-row">
                <div>
                  <strong>{t('Exporter les sorties en JSON')}</strong>
                  <span>
                    {t('Un fichier lisible contenant le profil, l’objectif et toutes les activités chargées.')}
                  </span>
                </div>
                <button type="button" className="btn btn--soft btn--sm" onClick={handleExport} disabled={activities.length === 0}>
                  <Download size={15} aria-hidden="true" /> {t('Exporter')}
                </button>
              </div>

              <div className="settings-row">
                <div>
                  <strong>{t('Réafficher le message de bienvenue')}</strong>
                  <span>
                    {onboardingDismissed
                      ? t('Le bandeau d’accueil a été masqué sur le tableau de bord.')
                      : t('Le bandeau d’accueil est déjà visible sur le tableau de bord.')}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn--soft btn--sm"
                  onClick={handleRestoreOnboarding}
                  disabled={!onboardingDismissed}
                >
                  <RotateCcw size={15} aria-hidden="true" /> {t('Réafficher')}
                </button>
              </div>

              <div className="settings-row settings-row--danger">
                <div>
                  <strong>{t('Réinitialiser les préférences')}</strong>
                  <span>
                    {t('Objectif, prénom, favoris, mode démo forcé et tutoriel reviennent aux valeurs par défaut.')}
                  </span>
                </div>
                {confirmReset ? (
                  <div className="confirm-group">
                    <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirmReset(false)}>
                      {t('Annuler')}
                    </button>
                    <button type="button" className="btn btn--danger btn--sm" onClick={handleReset}>
                      <Trash2 size={15} aria-hidden="true" /> {t('Confirmer')}
                    </button>
                  </div>
                ) : (
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirmReset(true)}>
                    <RotateCcw size={15} aria-hidden="true" /> {t('Réinitialiser')}
                  </button>
                )}
              </div>
            </div>
          </section>
        </div>

        <div className="settings-col">
          <section className="settings-card card" id="guide-garmin" aria-label={t('Guide de connexion Garmin')}>
            <header className="settings-card__head">
              <span className="settings-card__icon settings-card__icon--coral" aria-hidden="true">
                <BookOpen size={19} />
              </span>
              <div>
                <h2>{t('Brancher votre compte Garmin')}</h2>
                <p>{t('Une clé API personnelle, un fichier .env, et vos vraies sorties remplacent la démo.')}</p>
              </div>
            </header>

            <ol className="guide-steps">
              {GUIDE_STEPS.map((step, index) => (
                <li key={step.title}>
                  <span className="guide-steps__num" aria-hidden="true">
                    {index + 1}
                  </span>
                  <div>
                    <strong>{t(step.title)}</strong>
                    <p>{t(step.text)}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="code-block">
              <div className="code-block__bar">
                <span>
                  <Terminal size={14} aria-hidden="true" /> .env
                </span>
                <button type="button" className="code-block__copy" onClick={() => void handleCopyEnv()}>
                  {copied === 'env' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  {copied === 'env' ? t('Copié') : t('Copier')}
                </button>
              </div>
              <pre>
                <code>{envSnippet}</code>
              </pre>
            </div>

            <div className="callout callout--info">
              <Info size={17} aria-hidden="true" />
              <p>
                <strong>{t('À savoir :')}</strong>{' '}
                {t(
                  'L’accès aux données dépend de la disponibilité de la Garmin Connect Personal API. Le tracé GPS et les splits peuvent être partiels ; Garmin n’expose ni le matériel, ni le VO2 max, ni les records personnels via l’API. Sans clé valide, Stride reste pleinement utilisable en mode démo.',
                )}
              </p>
            </div>

            <details className="faq-item">
              <summary>
                <KeyRound size={16} aria-hidden="true" />{' '}
                {t('Alternative héritée : Garmin Health API (OAuth 1.0a)')}
              </summary>
              <p>
                {t(
                  'Optionnelle et réservée aux partenaires approuvés du Garmin Connect Developer Program, cette méthode n’est utilisée que si aucune clé API personnelle n’est définie. Si les deux sont présentes, la clé personnelle prime. Renseignez les quatre variables suivantes dans .env :',
                )}
              </p>
              <ul className="faq-list">
                <li>
                  <code>GARMIN_CLIENT_ID</code> —{' '}
                  {t('Consumer key de votre application Garmin Connect Developer Program.')}
                </li>
                <li>
                  <code>GARMIN_CLIENT_SECRET</code> — {t('Consumer secret associé à la clé ci-dessus.')}
                </li>
                <li>
                  <code>GARMIN_ACCESS_TOKEN</code> —{' '}
                  {t('Token OAuth 1.0a de l’utilisateur Garmin (obtenu via le flux d’autorisation).')}
                </li>
                <li>
                  <code>GARMIN_ACCESS_TOKEN_SECRET</code> —{' '}
                  {t('Secret du token utilisateur, conservé uniquement côté serveur.')}
                </li>
              </ul>
              <p>
                {t(
                  'Le flux OAuth 1.0a exige une application approuvée et un jeton utilisateur obtenu via le flux d’autorisation Garmin.',
                )}
              </p>
            </details>

            <details className="faq-item">
              <summary>
                <Server size={16} aria-hidden="true" /> {t('Ce que fait le serveur Express')}
              </summary>
              <p>
                {t(
                  'Le serveur échange la clé personnelle contre un jeton Bearer valable 24 h, mis en cache en mémoire et renouvelé automatiquement, puis interroge la liste et les détails d’activités de la Garmin Connect Personal API. En mode hérité, il signe chaque requête en OAuth 1.0a (HMAC-SHA1) et appelle les endpoints',
                )}{' '}
                <code>/wellness-api/rest/activities</code> {t('et')} <code>/wellness-api/rest/activityDetails</code>.{' '}
                {t(
                  'Les activités sont normalisées pour l’interface puis mises en cache cinq minutes. Routes exposées au navigateur :',
                )}{' '}
                <code>/api/status</code>, <code>/api/activities</code> {t('et')} <code>/api/activities/:id</code>
                {t(' ; aucun secret n’y figure.')}
              </p>
            </details>

            <details className="faq-item">
              <summary>
                <SlidersHorizontal size={16} aria-hidden="true" />{' '}
                {t('Variables d’environnement disponibles')}
              </summary>
              <ul className="faq-list">
                <li>
                  <code>GARMIN_PERSONAL_API_KEY</code>
                  {t(' — clé API personnelle Garmin Connect (recommandée ; alias : GARMIN_API_KEY).')}
                </li>
                <li>
                  <code>GARMIN_CLIENT_ID</code>
                  {t(' — consumer key OAuth 1.0a de l’application Garmin (alternative héritée).')}
                </li>
                <li>
                  <code>GARMIN_CLIENT_SECRET</code>
                  {t(' — consumer secret OAuth 1.0a associé.')}
                </li>
                <li>
                  <code>GARMIN_ACCESS_TOKEN</code>
                  {t(' — access token OAuth 1.0a de l’utilisateur Garmin.')}
                </li>
                <li>
                  <code>GARMIN_ACCESS_TOKEN_SECRET</code>
                  {t(' — secret de l’access token OAuth 1.0a.')}
                </li>
                <li>
                  <code>GARMIN_DEMO=1</code>
                  {t(' — force le mode démo côté serveur.')}
                </li>
                <li>
                  <code>GARMIN_DAYS=90</code>
                  {t(' — profondeur de l’historique récupéré (1 à 365 jours).')}
                </li>
                <li>
                  <code>GARMIN_MAX_HR=190</code>
                  {t(' — FC max de référence pour les zones cardiaques.')}
                </li>
                <li>
                  <code>GARMIN_MAX_ACTIVITIES=80</code>
                  {t(' — nombre maximal de sorties récupérées (80 par défaut).')}
                </li>
                <li>
                  <code>GARMIN_DETAIL_LIMIT=40</code>
                  {t(' — nombre maximal de sorties avec détails complets (40 par défaut).')}
                </li>
                <li>
                  <code>GARMIN_PERSONAL_API_BASE_URL</code>
                  {t(' — base de la Garmin Connect Personal API (par défaut https://personal.connectapi.garmin.com).')}
                </li>
                <li>
                  <code>GARMIN_API_BASE_URL</code>
                  {t(' — base de la Garmin Health API héritée (par défaut https://apis.garmin.com).')}
                </li>
                <li>
                  <code>API_PORT=8787</code>
                  {t(' — port du serveur Express.')}
                </li>
              </ul>
            </details>
          </section>

          <section className="settings-card card" aria-label={t('Questions fréquentes')}>
            <header className="settings-card__head">
              <span className="settings-card__icon settings-card__icon--amber" aria-hidden="true">
                <Lightbulb size={19} />
              </span>
              <div>
                <h2>{t('Questions fréquentes')}</h2>
                <p>{t('Les réponses aux petites hésitations du quotidien.')}</p>
              </div>
            </header>

            <div className="faq-list-wrap">
              {FAQ_ITEMS.map((item) => (
                <details key={item.question} className="faq-item">
                  <summary>{t(item.question)}</summary>
                  <p>{t(item.answer)}</p>
                </details>
              ))}
            </div>
          </section>
        </div>
      </div>

      <section className="card goal-preview" aria-label={t('Aperçu de l’objectif')}>
        <div className="goal-preview__ring">
          <GoalRing value={weekStats.distanceKm} goal={goalKm} size={132} stroke={10} />
        </div>
        <div className="goal-preview__text">
          <p className="eyebrow">{t('Aperçu de la semaine en cours')}</p>
          <h2>
            {weekStats.runCount > 0
              ? weekStats.distanceKm >= goalKm
                ? t('Objectif hebdomadaire déjà validé.')
                : t('Encore {km} km pour atteindre {goal} km.', {
                    km: formatKm(weekStats.remaining),
                    goal: goalKm,
                  })
              : t('Première sortie : lancez la semaine vers {goal} km.', { goal: goalKm })}
          </h2>
          <p>
            {t('Semaine du {start} · {runs} · {km} km parcourus.', {
              start: weekStats.startLabel,
              runs: t('{count} sortie|{count} sorties', { count: weekStats.runCount }),
              km: formatKm(weekStats.distanceKm),
            })}
            {weekStats.runCount === 0 && ` ${t('Les jours de repos comptent aussi : la régularité revient vite.')}`}
          </p>
          <div className="goal-preview__chips">
            {weekStats.runs.slice(0, 3).map((run) => (
              <span key={run.id} className="chip chip--static" style={{ ['--chip-color' as string]: RUN_TYPES[run.type].color }}>
                {t(RUN_TYPES[run.type].label)} · {formatKm(run.distanceKm)} km
              </span>
            ))}
          </div>
        </div>
        <Link to="/" className="btn btn--soft goal-preview__cta">
          <Sparkles size={16} aria-hidden="true" /> {t('Ouvrir le tableau de bord')}
        </Link>
      </section>
    </div>
  );
}
