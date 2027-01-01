import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import type { CSSProperties } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Gauge,
  Globe2,
  HeartPulse,
  Info,
  Lock,
  Medal,
  Sparkles,
  Target,
  Timer,
  TrendingUp,
  Trophy,
  Activity as ActivityIcon,
  Footprints,
  Flame,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useI18n } from '../i18n';
import { formatDayShort, parseDate } from '../lib/dates';
import { formatClock, formatKm, formatPace, formatPercent } from '../lib/format';
import { usePageTitle } from '../lib/usePageTitle';
import {
  RECORD_DISTANCES,
  WORLD_TIERS,
  computePersonalBests,
  type PersonalBest,
  type WorldRankingEstimate,
} from '../lib/records';
import { Vo2MaxEvolutionChart } from '../components/charts';
import type { Activity } from '../types';

/** Marker position (0–100) on a logarithmic scale from top 0.1 % to 100 %. */
function scalePosition(topPercent: number): number {
  const clamped = Math.min(100, Math.max(0.1, topPercent));
  const log = Math.log10(clamped); // -1 .. 2
  return Math.min(97, Math.max(3, ((log + 1) / 3) * 100));
}

interface RecordCardProps {
  record: PersonalBest;
}

function RecordCard({ record }: RecordCardProps) {
  const { t } = useI18n();
  const { def, achieved, activity, world } = record;
  const tierStyle = world
    ? ({ '--tier-color': world.tier.color, '--tier-soft': `${world.tier.color}1f` } as CSSProperties)
    : undefined;

  if (!achieved || !world || !activity || record.timeSec == null || record.paceSec == null) {
    const ratio = Math.min(100, (record.longestAvailableKm / def.distanceKm) * 100);
    const missing = Math.max(0, def.distanceKm - record.longestAvailableKm);
    return (
      <article
        className="record-card record-card--locked card"
        aria-label={t('Record {distance} : pas encore réalisé', { distance: t(def.label) })}
      >
        <header className="record-card__head">
          <div>
            <h2 className="record-card__distance">{t(def.label)}</h2>
            <p className="record-card__subtitle">{t(def.subtitle)}</p>
          </div>
          <span className="record-card__lock" aria-hidden="true">
            <Lock size={18} />
          </span>
        </header>

        <div className="record-card__locked-body">
          <span className="record-card__locked-value">—</span>
          <p className="record-card__locked-title">{t('Pas encore de record sur cette distance')}</p>
          <p className="record-card__locked-copy">
            {t('Distance la plus longue courue :')}{' '}
            <strong>{formatKm(record.longestAvailableKm)} km</strong>.
            {missing > 0.05
              ? ` ${t('Encore {km} km pour débloquer ce record.', { km: formatKm(missing) })}`
              : ` ${t('Lancez-vous sur cette distance pour établir votre premier temps.')}`}
          </p>
          <div
            className="record-card__lock-track"
            role="img"
            aria-label={t('{percent} % de la distance', { percent: Math.round(ratio) })}
          >
            <span style={{ width: `${Math.max(ratio > 0 ? 4 : 0, ratio)}%` }} />
          </div>
          <div className="record-card__lock-labels">
            <span>{t('{km} km parcourus', { km: formatKm(record.longestAvailableKm) })}</span>
            <span>
              {t('Objectif {km} km', {
                km: formatKm(def.distanceKm, def.distanceKm < 21 ? 0 : 1),
              })}
            </span>
          </div>
        </div>
      </article>
    );
  }

  const run: Activity = activity;
  const runDate = parseDate(run.date);
  const marker = scalePosition(world.topPercent);

  return (
    <article
      className="record-card card"
      style={tierStyle}
      aria-label={t('Record {distance} : {time}, top {percent} mondial', {
        distance: t(def.label),
        time: formatClock(record.timeSec),
        percent: world.topPercentLabel,
      })}
    >
      <header className="record-card__head">
        <div>
          <h2 className="record-card__distance">{t(def.label)}</h2>
          <p className="record-card__subtitle">{t(def.subtitle)}</p>
        </div>
        <span className="record-tier-badge">
          <Trophy size={13} aria-hidden="true" />
          {t(world.tier.label)}
        </span>
      </header>

      <div className="record-card__performance">
        <div className="record-card__time">{formatClock(record.timeSec)}</div>
        <div className="record-card__pace">
          <Gauge size={14} aria-hidden="true" />
          <span>{formatPace(record.paceSec)} /km</span>
          <em>·</em>
          <span>
            {record.isSegment
              ? t('segment dans une sortie de {km} km', { km: formatKm(run.distanceKm) })
              : t('sortie de {km} km', { km: formatKm(run.distanceKm) })}
          </span>
        </div>
      </div>

      <Link to={`/activities/${encodeURIComponent(run.id)}`} className="record-card__source">
        <span className="record-card__source-icon" aria-hidden="true">
          <Medal size={15} />
        </span>
        <span className="record-card__source-text">
          <strong>{run.title}</strong>
          <em>
            {formatDayShort(runDate)} · {run.location}
          </em>
        </span>
        <ArrowUpRight size={17} aria-hidden="true" />
      </Link>

      <div className="record-world">
        <div className="record-world__top">
          <span className="record-world__label">
            <Globe2 size={14} aria-hidden="true" /> {t('Classement mondial estimé')}
          </span>
          <strong className="record-world__top-percent">
            {t('Top {percent}', { percent: world.topPercentLabel })}
          </strong>
        </div>

        <div
          className="record-scale"
          role="img"
          aria-label={t('Position estimée : top {percent} des coureurs mondiaux', {
            percent: world.topPercentLabel,
          })}
        >
          <div className="record-scale__track">
            <span className="record-scale__zones" aria-hidden="true" />
            <span className="record-scale__marker" style={{ left: `${marker}%` }} />
          </div>
          <div className="record-scale__labels" aria-hidden="true">
            {[0.1, 1, 10, 50, 100].map((p) => (
              <span
                key={p}
                style={{ left: `${scalePosition(p)}%` }}
              >
                {t('Top {percent}', { percent: formatPercent(p, p < 1 ? 1 : 0) })}
              </span>
            ))}
          </div>
        </div>

        <p className="record-world__line">
          <TrendingUp size={15} aria-hidden="true" />
          <span>
            {t('Vous courez plus vite que')}{' '}
            <strong>
              {formatPercent(
                world.fasterThanPercent,
                Number.isInteger(world.fasterThanPercent) ? 0 : 1,
              )}
            </strong>{' '}
            {t('des coureurs mondiaux.')}
          </span>
        </p>

        {world.nextTier ? (
          <p className="record-world__next">
            <Target size={14} aria-hidden="true" />
            <span>
              {t('Pour entrer dans le')}{' '}
              <strong>
                {t('top {percent}', { percent: formatPercent(world.nextTier.topPercent, 0) })}
              </strong>
              {t(' : viser')}{' '}
              <strong>{formatClock(world.nextTier.targetTimeSec)}</strong>{' '}
              {t('({gain} à gagner).', { gain: formatClock(world.nextTier.gainSec) })}
            </span>
          </p>
        ) : (
          <p className="record-world__next record-world__next--elite">
            <Sparkles size={14} aria-hidden="true" />
            <span>{t('Niveau élite mondial atteint sur cette distance.')}</span>
          </p>
        )}
      </div>
    </article>
  );
}

function bestRecord(records: PersonalBest[]): PersonalBest | null {
  const achieved = records.filter((record) => record.achieved && record.world);
  if (achieved.length === 0) return null;
  return achieved.reduce((best, record) =>
    (record.world?.topPercent ?? 100) < (best.world?.topPercent ?? 100) ? record : best,
  );
}

export function RecordsPage() {
  const { lang, t } = useI18n();
  usePageTitle(t('Records personnels'));
  const { activities, runnerName } = useApp();
  const records = useMemo(() => computePersonalBests(activities), [activities, lang]);
  const achieved = useMemo(() => records.filter((record) => record.achieved), [records]);
  const best = useMemo(() => bestRecord(records), [records]);
  const longestAvailableKm = records[0]?.longestAvailableKm ?? 0;

  const totalDistanceKm = useMemo(
    () => activities.reduce((sum, run) => sum + (run.distanceKm || 0), 0),
    [activities],
  );
  const totalCalories = useMemo(
    () =>
      Math.round(
        activities.reduce((sum, run) => {
          const kcal = (run as Activity & { calories?: number }).calories;
          return sum + (typeof kcal === 'number' && Number.isFinite(kcal) ? kcal : 0);
        }, 0),
      ),
    [activities],
  );

  const averageTop =
    achieved.length > 0
      ? achieved.reduce((sum, record) => sum + (record.world?.topPercent ?? 100), 0) / achieved.length
      : null;
  const averageTopRounded = averageTop != null ? Math.round(averageTop * 10) / 10 : null;

  // Best VO2 max from activities
  const bestVo2Max = useMemo(() => {
    const vo2maxValues = activities
      .map((a) => a.vo2max)
      .filter((v): v is number => v != null && v > 0);
    return vo2maxValues.length > 0 ? Math.max(...vo2maxValues) : null;
  }, [activities]);

  const firstName = runnerName.trim().split(/\s+/)[0] || t('Coureur');
  const bestWorld: WorldRankingEstimate | null = best?.world ?? null;

  return (
    <div className="page records-page">
      <header className="page-head records-head">
        <div>
          <p className="eyebrow eyebrow--accent">
            <span className="pulse-dot" aria-hidden="true" />
            {t('Palmarès · {name}', { name: firstName })}
          </p>
          <h1 className="page-title">
            {t('Vos records,')} <span className="text-gradient">{t('face au monde.')}</span>
          </h1>
          <p className="page-subtitle">
            {t(
              'Vos meilleures performances sur les distances de référence, avec une estimation de votre niveau parmi les coureurs du monde entier.',
            )}
          </p>
        </div>

        {/* Lifetime distance and health data */}
        <div className="records-head__health">
          <article className="kpi-card card">
            <div className="kpi-card__top">
              <span className="kpi-card__icon" style={{ background: '#ff6b4a', color: '#fff' }}>
                <Gauge size={18} aria-hidden="true" />
              </span>
              <span className="kpi-card__delta-wrap" title={t('Meilleur VO2 max')}>
                <span className="delta-chip delta-chip--neutral">—</span>
              </span>
            </div>
            <div className="kpi-card__body">
              <span className="kpi-card__label">{t('VO2 max')}</span>
              <div className="kpi-card__value">
                {bestVo2Max != null ? (
                  <>
                    {bestVo2Max}
                    <small>{t('ml/kg/min')}</small>
                  </>
                ) : (
                  '—'
                )}
              </div>
              <span className="kpi-card__sub">{t('Meilleur relevé')}</span>
            </div>
          </article>

          <article className="kpi-card card">
            <div className="kpi-card__top">
              <span className="kpi-card__icon" style={{ background: '#5aa9ff', color: '#fff' }}>
                <Footprints size={18} aria-hidden="true" />
              </span>
              <span className="kpi-card__delta-wrap" title={t('Distance totale courue')}>
                <span className="delta-chip delta-chip--neutral">—</span>
              </span>
            </div>
            <div className="kpi-card__body">
              <span className="kpi-card__label">{t('Distance totale')}</span>
              <div className="kpi-card__value">
                {formatKm(totalDistanceKm)}
                <small>km</small>
              </div>
              <span className="kpi-card__sub">
                {t('Sur {count} sortie|{count} sorties', { count: activities.length })}
              </span>
            </div>
          </article>

          <article className="kpi-card card">
            <div className="kpi-card__top">
              <span className="kpi-card__icon" style={{ background: '#ff7a55', color: '#fff' }}>
                <Flame size={18} aria-hidden="true" />
              </span>
              <span className="kpi-card__delta-wrap" title={t('Calories brûlées totales')}>
                <span className="delta-chip delta-chip--neutral">—</span>
              </span>
            </div>
            <div className="kpi-card__body">
              <span className="kpi-card__label">{t('Calories')}</span>
              <div className="kpi-card__value">
                {totalCalories}
                <small>{t('kcal')}</small>
              </div>
              <span className="kpi-card__sub">{t('Total calorique')}</span>
            </div>
          </article>
        </div>

        <div className="records-head__actions">
          <Link to="/activities" className="btn btn--soft btn--sm">
            {t('Toutes mes sorties')} <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <section className="records-summary card" aria-label={t('Meilleur classement mondial')}>
        <div className="records-summary__glow" aria-hidden="true" />
        {best && bestWorld && best.activity && best.timeSec != null ? (
          <>
            <div className="records-summary__main">
              <p className="eyebrow">{t('Meilleur classement mondial')}</p>
              <div className="records-summary__value">
                <span>{t('Top')}</span>
                <strong style={{ color: bestWorld.tier.color }}>{bestWorld.topPercentLabel}</strong>
              </div>
              <p className="records-summary__detail">
                {t('sur')} <strong>{t(best.def.label)}</strong> · {formatClock(best.timeSec)} ·{' '}
                {formatPace(best.paceSec)} /km
              </p>
              <div className="records-summary__badges">
                <span
                  className="record-tier-badge"
                  style={
                    {
                      '--tier-color': bestWorld.tier.color,
                      '--tier-soft': `${bestWorld.tier.color}1f`,
                    } as CSSProperties
                  }
                >
                  <Trophy size={13} aria-hidden="true" /> {t(bestWorld.tier.label)}
                </span>
                <Link to={`/activities/${encodeURIComponent(best.activity.id)}`} className="text-link">
                  {t('Voir la sortie')} <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="records-summary__stats">
              <div className="records-stat">
                <span className="records-stat__icon records-stat__icon--lime" aria-hidden="true">
                  <Medal size={17} />
                </span>
                <div>
                  <strong>
                    {achieved.length}
                    <small> / {RECORD_DISTANCES.length}</small>
                  </strong>
                  <span>{t('Distances validées')}</span>
                </div>
              </div>
              <div className="records-stat">
                <span className="records-stat__icon records-stat__icon--coral" aria-hidden="true">
                  <Timer size={17} />
                </span>
                <div>
                  <strong>
                    {averageTopRounded != null
                      ? t('Top {percent}', {
                          percent: formatPercent(
                            averageTopRounded,
                            Number.isInteger(averageTopRounded) ? 0 : 1,
                          ),
                        })
                      : '—'}
                  </strong>
                  <span>{t('Classement moyen sur vos records')}</span>
                </div>
              </div>
              <div className="records-stat">
                <span className="records-stat__icon records-stat__icon--teal" aria-hidden="true">
                  <TrendingUp size={17} />
                </span>
                <div>
                  <strong>{formatKm(longestAvailableKm)} km</strong>
                  <span>{t('Plus longue distance courue')}</span>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="records-summary__empty">
            <span className="records-summary__empty-icon" aria-hidden="true">
              <Trophy size={22} />
            </span>
            <div>
              <h2>{t('Aucun record pour l’instant')}</h2>
              <p>
                {t(
                  'Enregistrez une première sortie d’au moins 1 km pour débloquer vos records personnels et votre classement mondial estimé.',
                )}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* VO2 max evolution chart */}
      <section className="records-vo2max card" aria-label={t('Évolution du VO2 max')}>
        <header className="card-head">
          <div>
            <p className="eyebrow">{t('Forme cardio')}</p>
            <h2 className="card-title">{t('Évolution du VO2 max au fil du temps')}</h2>
          </div>
          <span className="card-head__icon" aria-hidden="true">
            <ActivityIcon size={18} />
          </span>
        </header>
        <div className="records-vo2max__chart">
          <Vo2MaxEvolutionChart
            data={activities
              .filter((a) => a.vo2max != null && a.vo2max > 0)
              .map((a) => ({ date: a.date, vo2max: a.vo2max!, activityId: a.id }))}
            height={260}
          />
        </div>
      </section>

      <section className="records-grid" aria-label={t('Records personnels par distance')}>
        {records.map((record) => (
          <RecordCard key={record.def.id} record={record} />
        ))}
      </section>

      <section
        className="records-method card"
        aria-label={t('Méthodologie des classements mondiaux')}
      >
        <header className="card-head">
          <div>
            <p className="eyebrow">{t('Méthodologie')}</p>
            <h2 className="card-title">{t('Comment lire votre classement mondial ?')}</h2>
          </div>
          <span className="card-head__icon" aria-hidden="true">
            <Info size={18} />
          </span>
        </header>

        <div className="records-method__grid">
          <div>
            <h3>
              <span className="records-method__num">1</span> {t('Calcul des records')}
            </h3>
            <p>
              {t(
                'Pour chaque distance de référence, Stride recherche votre meilleur segment continu dans toutes vos sorties. Un 10 km peut donc être extrait d’une sortie plus longue : le temps affiché correspond alors au segment le plus rapide de la sortie.',
              )}
            </p>
          </div>
          <div>
            <h3>
              <span className="records-method__num">2</span> {t('Estimation du niveau mondial')}
            </h3>
            <p>
              {t(
                'Le « Top X % » est estimé à partir de repères de performance établis sur la population des coureurs amateurs (tous âges et genres confondus). « Top 12 % » signifie que votre temps est plus rapide que 88 % des coureurs de référence.',
              )}
            </p>
          </div>
          <div>
            <h3>
              <span className="records-method__num">3</span> {t('Prochains paliers')}
            </h3>
            <p>
              {t(
                'Chaque record affiche le temps à viser pour atteindre le palier supérieur (top 60 %, 35 %, 15 %, 5 % puis 1 %). Ce sont des estimations indicatives, pas un classement officiel.',
              )}
            </p>
          </div>
        </div>

        <div className="records-tiers" aria-label={t('Niveaux mondiaux')}>
          {WORLD_TIERS.map((tier) => (
            <span
              key={tier.label}
              className={`records-tier-chip ${bestWorld?.tier.label === t(tier.label) ? 'is-current' : ''}`}
              style={{ '--tier-color': tier.color } as CSSProperties}
              title={t(tier.description)}
            >
              <i aria-hidden="true" />
              {t(tier.label)}
              <em>
                {t('≤ {percent}', { percent: formatPercent(tier.maxTopPercent, 0) })}
              </em>
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}