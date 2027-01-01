import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Activity as ActivityIcon,
  ArrowLeft,
  ArrowRight,
  Award,
  CalendarDays,
  Clock,
  Cloud,
  CloudRain,
  CloudSun,
  Download,
  Droplets,
  Flame,
  Footprints,
  Gauge,
  HeartPulse,
  MapPin,
  Mountain,
  Pencil,
  Star,
  Sun,
  Tag,
  Target,
  Thermometer,
  TrendingUp,
  Wind,
  Zap,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { DEFAULT_MAX_HR, HR_ZONES, RUN_TYPES } from '../lib/runMeta';
import { formatFullDate, formatTime, parseDate } from '../lib/dates';
import {
  formatClock,
  formatDurationLong,
  formatKm,
  formatNumber,
  formatPace,
  formatPercent,
} from '../lib/format';
import { usePageTitle } from '../lib/usePageTitle';
import { useApp } from '../context/AppContext';
import { fetchActivityDetail } from '../lib/api';
import type { Activity, WeatherCondition } from '../types';
import { RouteMap } from '../components/RouteMap';
import { MetricChart } from '../components/MetricChart';
import { RunTypeBadge } from '../components/RunTypeBadge';
import { RunNavCard } from '../components/RunItems';

function getWorkoutBadge(type: string) {
  const workoutTypes: Record<string, { label: string; icon: typeof Zap }> = {
    fractionne: { label: 'Fractionné', icon: Zap },
    tempo: { label: 'Tempo', icon: Target },
    long: { label: 'Sortie longue', icon: Footprints },
    recup: { label: 'Récupération', icon: HeartPulse },
    trail: { label: 'Trail', icon: Mountain },
    endurance: { label: 'Endurance', icon: ActivityIcon },
  };
  const config = workoutTypes[type];
  if (!config) return null;
  const { label, icon: Icon } = config;
  return <span className="workout-badge" aria-label={label}><Icon size={13} aria-hidden="true" /> {label}</span>;
}

const WEATHER_ICONS: Record<WeatherCondition, typeof Sun> = {
  sunny: Sun,
  partly: CloudSun,
  cloudy: Cloud,
  rain: CloudRain,
  wind: Wind,
};

const WEATHER_LABELS: Record<WeatherCondition, string> = {
  sunny: 'Ciel dégagé',
  partly: 'Éclaircies',
  cloudy: 'Couvert',
  rain: 'Pluie fine',
  wind: 'Venteux',
};

interface GpxPoint {
  lat: number;
  lng: number;
  t: number;
  ele?: number | null;
  hr?: number | null;
  cad?: number | null;
}

function isValidCoordinate(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** Build a GPX 1.1 track with heart-rate and cadence extensions from the run. */
function buildGpx(run: Activity, typeLabel: string): string | null {
  let points: GpxPoint[] = [];
  const streamPoints = run.streams.filter((point) => isValidCoordinate(point.lat, point.lng));

  if (streamPoints.length >= 2) {
    points = streamPoints.map((point) => ({
      lat: point.lat,
      lng: point.lng,
      t: point.t,
      ele: point.elev,
      hr: point.hr,
      cad: point.cadence,
    }));
  } else if (run.route.length >= 2) {
    const count = run.route.length;
    points = run.route.map(([lat, lng], index) => ({
      lat,
      lng,
      t: Math.round((run.durationSec * index) / (count - 1)),
    }));
  }

  if (points.length < 2) return null;

  const startMs = parseDate(run.date).getTime();
  const trackPoints = points.map((point) => {
    const time = new Date(startMs + Math.max(0, point.t) * 1000).toISOString();
    const ele = point.ele != null && Number.isFinite(point.ele) ? `<ele>${point.ele.toFixed(1)}</ele>` : '';
    const extensions: string[] = [];
    if (point.hr != null && point.hr > 0) extensions.push(`<gpxtpx:hr>${Math.round(point.hr)}</gpxtpx:hr>`);
    if (point.cad != null && point.cad > 0) {
      extensions.push(`<gpxtpx:cad>${Math.round(point.cad)}</gpxtpx:cad>`);
    }
    const ext = extensions.length
      ? `<extensions><gpxtpx:TrackPointExtension>${extensions.join('')}</gpxtpx:TrackPointExtension></extensions>`
      : '';
    return `      <trkpt lat="${point.lat.toFixed(6)}" lon="${point.lng.toFixed(6)}">${ele}<time>${time}</time>${ext}</trkpt>`;
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="Stride" xmlns="http://www.topografix.com/GPX/1/1" xmlns:gpxtpx="http://www.garmin.com/xmlschemas/TrackPointExtension/v1">',
    '  <metadata>',
    `    <name>${escapeXml(run.title)}</name>`,
    `    <time>${new Date(startMs).toISOString()}</time>`,
    '  </metadata>',
    '  <trk>',
    `    <name>${escapeXml(run.title)}</name>`,
    `    <type>${escapeXml(typeLabel)}</type>`,
    '    <trkseg>',
    ...trackPoints,
    '    </trkseg>',
    '  </trk>',
    '</gpx>',
    '',
  ].join('\n');
}

function triggerDownload(filename: string, content: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

interface SecondaryStat {
  key: string;
  icon: typeof Flame;
  label: string;
  value: string;
  unit: string;
  hint?: string;
}

function splitHue(ratio: number): string {
  const clamped = Math.min(1, Math.max(0, ratio));
  const hue = 78 - clamped * 66;
  return `hsl(${Math.round(hue)} 92% 62%)`;
}

function effortLabel(value: number): string {
  if (value <= 2) return 'Très facile';
  if (value <= 4) return 'Facile';
  if (value <= 6) return 'Modéré';
  if (value <= 8) return 'Difficile';
  return 'Très difficile';
}

function formatCount(value: number): string {
  return formatNumber(value, Number.isInteger(value) ? 0 : 1);
}

function SectionHeader({
  eyebrow,
  title,
  sub,
  icon: Icon,
  badge,
}: {
  eyebrow: string;
  title: string;
  sub?: string;
  icon?: typeof Flame;
  badge?: React.ReactNode;
}) {
  return (
    <header className="card-head">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="card-title">{title}</h2>
        {sub && <p className="card-sub">{sub}</p>}
      </div>
      {Icon && (
        <span className="card-head__icon" aria-hidden="true">
          <Icon size={18} />
        </span>
      )}
      {badge && <span className="card-head__badge">{badge}</span>}
    </header>
  );
}

export function ActivityDetailPage() {
  const { t, lang } = useI18n();
  const { id } = useParams<{ id: string }>();
  const { activities, favorites, toggleFavorite, notify } = useApp();
  const [pulseKey, setPulseKey] = useState(0);
  const [detailRun, setDetailRun] = useState<Activity | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  const sorted = useMemo(
    () => [...activities].sort((a, b) => b.date.localeCompare(a.date)),
    [activities],
  );
  const listRun = useMemo(() => activities.find((item) => item.id === id), [activities, id]);
  // Use detailRun if loaded, otherwise fall back to listRun
  const run = detailRun ?? listRun;
  
  // Fetch full activity detail if not already loaded
  useEffect(() => {
    if (listRun && listRun.detailStatus === 'unfetched' && id) {
      setIsLoadingDetail(true);
      fetchActivityDetail(id)
        .then((detail) => {
          setDetailRun(detail);
          setIsLoadingDetail(false);
        })
        .catch((error) => {
          console.error('[ActivityDetailPage] Failed to fetch activity detail:', error);
          notify(t('Impossible de charger les détails de la sortie.'), 'warning');
          setIsLoadingDetail(false);
        });
    }
  }, [id, listRun?.detailStatus, notify]);

  usePageTitle(run ? run.title : t('Sortie introuvable'));

  const index = run ? sorted.findIndex((item) => item.id === run.id) : -1;
  const newerRun = index > 0 ? sorted[index - 1] : null;
  const olderRun = index >= 0 && index < sorted.length - 1 ? sorted[index + 1] : null;

  const gpx = useMemo(
    () => (run ? buildGpx(run, t(RUN_TYPES[run.type].label)) : null),
    [run, lang, t],
  );
  const secondaryStats = useMemo<SecondaryStat[]>(() => {
    if (!run) return [];
    const stats: SecondaryStat[] = [
      {
        key: 'elevation',
        icon: Mountain,
        label: t('Dénivelé positif'),
        value: formatCount(run.elevationGain),
        unit: t('m D+'),
        hint: run.elevationLoss > 0 ? t('−{loss} m en descente', { loss: formatCount(run.elevationLoss) }) : undefined,
      },
    ];
    if (run.calories > 0) {
      stats.push({ key: 'calories', icon: Flame, label: t('Calories'), value: formatCount(run.calories), unit: t('kcal') });
    }
    if (run.cadence != null) {
      stats.push({
        key: 'cadence',
        icon: Footprints,
        label: t('Cadence moyenne'),
        value: formatCount(run.cadence),
        unit: t('pas/min'),
      });
    }
    if (run.trainingLoad != null) {
      stats.push({
        key: 'load',
        icon: TrendingUp,
        label: t('Charge d’entraînement'),
        value: formatCount(run.trainingLoad),
        unit: t('pts'),
      });
    }
    if (run.vo2max != null) {
      stats.push({
        key: 'vo2',
        icon: ActivityIcon,
        label: t('VO2 max estimé'),
        value: formatCount(run.vo2max),
        unit: t('ml/kg/min'),
      });
    }
    if (run.perceivedEffort != null) {
      stats.push({
        key: 'effort',
        icon: Target,
        label: t('Effort perçu'),
        value: `${run.perceivedEffort}/10`,
        unit: '',
      });
    }
    return stats;
  }, [run, lang, t]);

  const splitSummary = useMemo(() => {
    if (!run || run.splits.length === 0) return null;
    const sortedSplits = [...run.splits].sort((a, b) => a.paceSec - b.paceSec);
    const fastest = sortedSplits[0];
    const slowest = sortedSplits[sortedSplits.length - 1];
    return { fastest, slowest };
  }, [run]);

  const zoneRows = useMemo(() => {
    if (!run) return [];
    const total = run.hrZones.reduce((sum, zone) => sum + Math.max(0, zone.seconds), 0);
    const max = Math.max(1, ...run.hrZones.map((zone) => zone.seconds));
    return HR_ZONES.map((meta) => {
      const seconds = run.hrZones.find((zone) => zone.zone === meta.zone)?.seconds ?? 0;
      return {
        ...meta,
        seconds,
        percent: total > 0 ? (seconds / total) * 100 : 0,
        width: total > 0 ? Math.max(seconds > 0 ? 3 : 0, (seconds / max) * 100) : 0,
      };
    });
  }, [run]);

  const zoneTotal = useMemo(
    () => (run ? run.hrZones.reduce((sum, zone) => sum + Math.max(0, zone.seconds), 0) : 0),
    [run],
  );

  const dynamicsRows = useMemo(() => {
    if (!run) return [];
    const rows: Array<{ label: string; value: string; hint: string }> = [];
    if (run.cadence != null) {
      rows.push({
        label: t('Cadence moyenne'),
        value: t('{cadence} pas/min', { cadence: formatCount(run.cadence) }),
        hint:
          run.maxCadence != null
            ? t('Max {max} pas/min', { max: formatCount(run.maxCadence) })
            : t('Idéalement 170–180 pas/min'),
      });
    }
    if (run.strideLengthM != null) {
      rows.push({
        label: t('Longueur de foulée'),
        value: `${formatNumber(run.strideLengthM, 2)} m`,
        hint: t('Distance parcourue par pas'),
      });
    }
    if (run.groundContactMs != null) {
      rows.push({
        label: t('Temps de contact au sol'),
        value: `${formatCount(run.groundContactMs)} ms`,
        hint: t('Plus court = foulée plus dynamique'),
      });
    }
    if (run.verticalOscillationCm != null) {
      rows.push({
        label: t('Oscillation verticale'),
        value: `${formatNumber(run.verticalOscillationCm, 1)} cm`,
        hint: t('Rebond vertical à chaque foulée'),
      });
    }
    if (run.aerobicTE != null) {
      rows.push({
        label: t('Effet aérobie'),
        value: `${formatNumber(run.aerobicTE, 1)} / 5`,
        hint: t('Impact sur l’endurance'),
      });
    }
    if (run.anaerobicTE != null) {
      rows.push({
        label: t('Effet anaérobie'),
        value: `${formatNumber(run.anaerobicTE, 1)} / 5`,
        hint: t('Impact sur la vitesse'),
      });
    }
    if (run.trainingLoad != null) {
      rows.push({
        label: t('Charge d’entraînement'),
        value: `${formatCount(run.trainingLoad)} ${t('pts')}`,
        hint: t('Charge globale de la séance'),
      });
    }
    return rows;
  }, [run, lang, t]);

  if (!run) {
    return (
      <div className="page detail-page">
        <div className="card empty-state empty-state--large">
          <span className="empty-state__icon" aria-hidden="true">
            <Footprints size={26} />
          </span>
          <h2>{t('Cette sortie est introuvable')}</h2>
          <p>
            {t(
              'Elle a peut-être été remplacée lors d’une synchronisation, ou le lien est incomplet. Toutes vos autres sorties sont disponibles dans la liste.',
            )}
          </p>
          <Link to="/activities" className="btn btn--primary">
            <ArrowLeft size={16} aria-hidden="true" /> {t('Retour aux sorties')}
          </Link>
        </div>
      </div>
    );
  }

  const meta = RUN_TYPES[run.type];
  const date = parseDate(run.date);
  const isFavorite = favorites.includes(run.id);
  const WeatherIcon = run.weather ? WEATHER_ICONS[run.weather.condition] ?? CloudSun : CloudSun;
  const perceivedEffortLabel = run.perceivedEffort != null ? t(effortLabel(run.perceivedEffort)) : null;

  const handleExportGpx = () => {
    if (!gpx) {
      notify(t('Aucune trace GPS à exporter pour cette sortie.'), 'warning');
      return;
    }
    const safeName = run.id.replace(/[^a-zA-Z0-9-_]/g, '-');
    triggerDownload(`stride-${safeName}.gpx`, gpx, 'application/gpx+xml');
    notify(t('Fichier GPX exporté. Il s’ouvre dans Garmin Connect, Strava ou Komoot.'), 'success');
  };

  const handleFavorite = () => {
    toggleFavorite(run.id);
    setPulseKey((value) => value + 1);
    notify(t(isFavorite ? 'Sortie retirée des favoris.' : 'Sortie ajoutée à vos favoris.'), 'success');
  };

  const fastestPace = splitSummary?.fastest.paceSec ?? 1;
  const slowestPace = splitSummary?.slowest.paceSec ?? 1;
  const paceSpread = Math.max(1, slowestPace - fastestPace);

  // Detect interval pattern in splits (for structured workouts)
  const intervalPattern = useMemo(() => {
    if (!run.splits || run.splits.length < 4) return null;
    const paces = run.splits.map((s) => s.paceSec);
    const paceDiff = Math.max(...paces) - Math.min(...paces);
    if (paceDiff < 30) return null; // Not enough variation for intervals
    
    // Try to detect repeating pattern (e.g., fast/slow/fast/slow)
    const fastPaces = paces.filter((p) => p < (Math.min(...paces) + paceSpread * 0.3));
    const slowPaces = paces.filter((p) => p > (Math.max(...paces) - paceSpread * 0.3));
    if (fastPaces.length >= 2 && slowPaces.length >= 2) {
      // Check for alternating pattern
      let alternations = 0;
      for (let i = 1; i < paces.length; i++) {
        const prevFast = paces[i - 1] < (Math.min(...paces) + paceSpread * 0.5);
        const currFast = paces[i] < (Math.min(...paces) + paceSpread * 0.5);
        if (prevFast !== currFast) alternations++;
      }
      if (alternations >= 3) {
        return { type: 'interval', fastCount: fastPaces.length, slowCount: slowPaces.length };
      }
    }
    return { type: 'variable', fastCount: fastPaces.length, slowCount: slowPaces.length };
  }, [run.splits, paceSpread]);

  return (
    <div className="page detail-page" style={{ ['--type-color' as string]: meta.color }}>
      <div className="detail-topbar">
        <Link to="/activities" className="back-link">
          <ArrowLeft size={16} aria-hidden="true" /> {t('Toutes les sorties')}
        </Link>
        <div className="detail-topbar__nav">
          {olderRun ? (
            <Link
              to={`/activities/${encodeURIComponent(olderRun.id)}`}
              className="btn btn--ghost btn--sm"
              aria-label={t('Sortie précédente : {title}', { title: olderRun.title })}
            >
              <ArrowLeft size={15} aria-hidden="true" /> {t('Précédente')}
            </Link>
          ) : (
            <span className="btn btn--ghost btn--sm is-disabled" aria-disabled="true">
              <ArrowLeft size={15} aria-hidden="true" /> {t('Précédente')}
            </span>
          )}
          {newerRun ? (
            <Link
              to={`/activities/${encodeURIComponent(newerRun.id)}`}
              className="btn btn--ghost btn--sm"
              aria-label={t('Sortie suivante : {title}', { title: newerRun.title })}
            >
              {t('Suivante')} <ArrowRight size={15} aria-hidden="true" />
            </Link>
          ) : (
            <span className="btn btn--ghost btn--sm is-disabled" aria-disabled="true">
              {t('Suivante')} <ArrowRight size={15} aria-hidden="true" />
            </span>
          )}
        </div>
      </div>

      <header className="detail-hero card">
        <div className="detail-hero__glow" aria-hidden="true" />
        <div className="detail-hero__top">
          <div className="detail-hero__badges">
            <RunTypeBadge type={run.type} />
            <span className={`source-badge ${run.source === 'garmin' ? 'source-badge--live' : ''}`}>
              {run.source === 'garmin' ? t('Garmin Connect') : t('Données de démo')}
            </span>
            {run.weather && (
              <span
                className="weather-chip"
                title={t('Ressenti {temp} °C', { temp: Math.round(run.weather.feelsLikeC) })}
              >
                <WeatherIcon size={15} aria-hidden="true" />
                {Math.round(run.weather.tempC)} °C · {t(WEATHER_LABELS[run.weather.condition])}
              </span>
            )}
          </div>

          <div className="detail-hero__actions">
            <button
              type="button"
              className={`btn btn--soft btn--sm detail-fav ${isFavorite ? 'is-active' : ''}`}
              onClick={handleFavorite}
              aria-pressed={isFavorite}
            >
              <Star size={15} aria-hidden="true" fill={isFavorite ? 'currentColor' : 'none'} />
              <span key={pulseKey} className="detail-fav__label">
                {t(isFavorite ? 'Favori' : 'Ajouter aux favoris')}
              </span>
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={handleExportGpx}
              disabled={!gpx}
              title={gpx ? t('Télécharger le parcours au format GPX') : t('Pas de trace GPS disponible')}
            >
              <Download size={15} aria-hidden="true" /> {t('Exporter en GPX')}
            </button>
          </div>
        </div>

        <div className="detail-hero__title">
          <h1>{run.title}</h1>
          <p className="detail-hero__meta">
            <span>
              <CalendarDays size={15} aria-hidden="true" /> {formatFullDate(date)}
            </span>
            <span>
              <Clock size={15} aria-hidden="true" /> {formatTime(date)}
            </span>
            <span>
              <MapPin size={15} aria-hidden="true" /> {run.location}
              {run.city ? ` · ${run.city}` : ''}
            </span>
            {run.gear && (
              <span>
                <Tag size={15} aria-hidden="true" /> {run.gear}
              </span>
            )}
          </p>
        </div>

        <dl className="detail-hero__stats">
          <div className="hero-stat hero-stat--primary">
            <dt>{t('Distance')}</dt>
            <dd>
              {formatKm(run.distanceKm)}
              <small>km</small>
            </dd>
          </div>
          <div className="hero-stat">
            <dt>{t('Temps')}</dt>
            <dd>
              {formatClock(run.durationSec)}
              <small>{formatDurationLong(run.durationSec)}</small>
            </dd>
          </div>
          <div className="hero-stat">
            <dt>{t('Allure moyenne')}</dt>
            <dd>
              {formatPace(run.paceSec)}
              <small>/km</small>
            </dd>
          </div>
          <div className="hero-stat hero-stat--hr">
            <dt>{t('FC moyenne')}</dt>
            <dd>
              {run.avgHr > 0 ? run.avgHr : '—'}
              <small>{run.avgHr > 0 ? t('bpm · max {max}', { max: run.maxHr }) : 'bpm'}</small>
            </dd>
          </div>
        </dl>
      </header>

      {secondaryStats.length > 0 && (
        <section className="detail-secondary" aria-label={t('Autres statistiques')}>
          {secondaryStats.map((stat) => {
            const Icon = stat.icon;
            return (
              <article key={stat.key} className="mini-stat card">
                <span className="mini-stat__icon" aria-hidden="true">
                  <Icon size={17} />
                </span>
                <div>
                  <span className="mini-stat__label">{stat.label}</span>
                  <strong className="mini-stat__value">
                    {stat.value}
                    {stat.unit && <small> {stat.unit}</small>}
                  </strong>
                  {stat.hint && <span className="mini-stat__hint">{stat.hint}</span>}
                </div>
              </article>
            );
          })}
        </section>
      )}

      <div className="detail-grid">
        <div className="detail-main">
          <section className="card detail-map-card" aria-label={t('Parcours de la sortie')}>
            <SectionHeader
              eyebrow={t('Tracé GPS')}
              title={t('Le parcours')}
              sub={t('{route} · {distance} km · {gain} m D+', {
                route: run.routeName || run.location,
                distance: formatKm(run.distanceKm),
                gain: formatCount(run.elevationGain),
              })}
              icon={MapPin}
            />
            {isLoadingDetail && listRun && !detailRun ? (
              <div className="detail-skeleton" style={{ minHeight: 300 }}>
                <div className="skeleton-loader" />
              </div>
            ) : (
              <RouteMap activity={run} />
            )}
          </section>

          <section className="card detail-chart-card" aria-label={t('Analyse de la sortie')}>
            <SectionHeader
              eyebrow={t('Analyse')}
              title={t('Courbes de la sortie')}
              sub={t('Basculez entre FC, allure, altitude et cadence pour lire votre séance.')}
              icon={TrendingUp}
            />
            {isLoadingDetail && listRun && !detailRun ? (
              <div className="detail-skeleton" style={{ minHeight: 300 }}>
                <div className="skeleton-loader" />
              </div>
            ) : (
              <MetricChart streams={run.streams} />
            )}
          </section>

          <section className="card detail-splits-card" aria-label={t('Splits par kilomètre')}>
            <SectionHeader
              eyebrow={t('Découpage')}
              title={t('Splits par kilomètre')}
              sub={
                run.splits.length > 0
                  ? t('{fractions} · allure, FC et dénivelé', {
                      fractions: t('{count} fraction|{count} fractions', { count: run.splits.length }),
                    })
                  : undefined
              }
              icon={Gauge}
              badge={getWorkoutBadge(run.type)}
            />

            {run.splits.length === 0 ? (
              <div className="chart-empty chart-empty--inline">
                <span className="chart-empty__picto" aria-hidden="true">
                  <Gauge size={22} />
                </span>
                <p>{t('Les splits ne sont pas disponibles pour cette sortie.')}</p>
                <span>{t('Ils sont calculés à partir des données détaillées fournies par Garmin.')}</span>
              </div>
            ) : (
              <>
                {splitSummary && run.splits.length > 1 && (
                  <div className="split-highlights">
                    <span className="split-highlight split-highlight--fast">
                      <Zap size={14} aria-hidden="true" />{' '}
                      {t('Km le plus rapide : {pace} /km', { pace: formatPace(splitSummary.fastest.paceSec) })}
                    </span>
                    <span className="split-highlight">
                      <Clock size={14} aria-hidden="true" />{' '}
                      {t('Km le plus lent : {pace} /km', { pace: formatPace(splitSummary.slowest.paceSec) })}
                    </span>
                  </div>
                )}

                {intervalPattern && (
                  <div className="interval-summary">
                    <span className="interval-badge">
                      <Zap size={13} aria-hidden="true" />
                      {intervalPattern.type === 'interval' 
                        ? t('Entraînement intervalle détecté') 
                        : t('Allure variable détectée')}
                    </span>
                    <span className="interval-stats">
                      {intervalPattern.fastCount > 0 && (
                        <span className="interval-stat interval-stat--fast">
                          <span className="interval-stat__label">{t('Rapides')}</span>
                          <strong>{intervalPattern.fastCount}</strong>
                        </span>
                      )}
                      {intervalPattern.slowCount > 0 && (
                        <span className="interval-stat interval-stat--slow">
                          <span className="interval-stat__label">{t('Lents / récup')}</span>
                          <strong>{intervalPattern.slowCount}</strong>
                        </span>
                      )}
                    </span>
                  </div>
                )}

                <div className="splits-table-wrap">
                  <table className="splits-table">
                    <caption className="sr-only">{t('Détail des splits par kilomètre')}</caption>
                    <thead>
                      <tr>
                        <th scope="col">{t('Km')}</th>
                        <th scope="col">{t('Allure')}</th>
                        <th scope="col">{t('FC moy.')}</th>
                        <th scope="col">{t('D+')}</th>
                        <th scope="col" className="splits-table__bar-col">
                          {t('Rythme')}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {run.splits.map((split) => {
                        const ratio = (split.paceSec - fastestPace) / paceSpread;
                        const clamped = Math.min(1, Math.max(0, ratio));
                        const barWidth = Math.round(100 - clamped * 74);
                        const isFastest =
                          splitSummary != null && split.paceSec === splitSummary.fastest.paceSec && run.splits.length > 1;
                        const isSlowest =
                          splitSummary != null && split.paceSec === splitSummary.slowest.paceSec && run.splits.length > 1;
                        return (
                          <tr
                            key={split.index}
                            className={`${isFastest ? 'is-fastest' : ''} ${isSlowest ? 'is-slowest' : ''}`}
                          >
                            <th scope="row">
                              <span className="split-index">
                                {split.partial ? formatKm(split.distanceKm, 2) : split.index}
                              </span>
                              <small>{split.partial ? t('km (partiel)') : 'km'}</small>
                            </th>
                            <td>
                              <strong>{formatPace(split.paceSec)}</strong>
                              <small>/km</small>
                            </td>
                            <td>
                              <strong>{split.hr > 0 ? split.hr : '—'}</strong>
                              {split.hr > 0 && <small>bpm</small>}
                            </td>
                            <td>
                              <strong>+{split.elevGain}</strong>
                              <small>m</small>
                            </td>
                            <td className="splits-table__bar-col">
                              <div
                                className="split-bar"
                                role="img"
                                aria-label={t('Allure {pace} par kilomètre', { pace: formatPace(split.paceSec) })}
                              >
                                <span
                                  style={{
                                    width: `${barWidth}%`,
                                    background: splitHue(clamped),
                                  }}
                                />
                              </div>
                              {isFastest && (
                                <span className="split-tag split-tag--fast">
                                  <Zap size={11} aria-hidden="true" /> {t('Rapide')}
                                </span>
                              )}
                              {isSlowest && !isFastest && <span className="split-tag">{t('Plus lent')}</span>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>

          <section className="card detail-zones-card" aria-label={t('Zones cardiaques')}>
            <SectionHeader
              eyebrow={t('Intensité')}
              title={t('Temps par zone cardiaque')}
              sub={
                zoneTotal > 0
                  ? t('{duration} analysées · FC max de référence {max} bpm', {
                      duration: formatDurationLong(zoneTotal),
                      max: run.hrMaxReference ?? DEFAULT_MAX_HR,
                    })
                  : undefined
              }
              icon={HeartPulse}
            />

            {zoneTotal === 0 ? (
              <div className="chart-empty chart-empty--inline">
                <span className="chart-empty__picto" aria-hidden="true">
                  <HeartPulse size={22} />
                </span>
                <p>{t('Pas de données cardiaques pour cette sortie.')}</p>
                <span>{t('Les zones se remplissent dès qu’une ceinture ou montre partage la FC.')}</span>
              </div>
            ) : (
              <ul className="detail-zones">
                {zoneRows.map((zone) => (
                  <li key={zone.zone} className={zone.seconds === 0 ? 'is-empty' : ''}>
                    <div className="detail-zones__label">
                      <span className="detail-zones__short" style={{ color: zone.color, background: `${zone.color}1f` }}>
                        {zone.short}
                      </span>
                      <div>
                        <strong>{t(zone.label)}</strong>
                        <small>{t(zone.description)}</small>
                      </div>
                    </div>
                    <div className="detail-zones__track">
                      <span
                        className="detail-zones__fill"
                        style={{ width: `${zone.width}%`, background: zone.color }}
                      />
                    </div>
                    <div className="detail-zones__value">
                      <strong>{zone.seconds > 0 ? formatClock(zone.seconds) : '—'}</strong>
                      <small>{formatPercent(zone.percent)}</small>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="detail-side">
          <section className="card detail-notes-card">
            <SectionHeader eyebrow={t('Ressenti')} title={t('Notes & effort')} icon={Pencil} />
            {run.notes ? (
              <blockquote className="detail-notes__quote">{run.notes}</blockquote>
            ) : (
              <p className="detail-notes__empty">{t('Aucune note n’a été ajoutée pour cette sortie.')}</p>
            )}

            {run.perceivedEffort != null && (
              <div className="effort-meter">
                <div className="effort-meter__head">
                  <span>{t('Effort perçu')}</span>
                  <strong>
                    {run.perceivedEffort}/10 · {perceivedEffortLabel}
                  </strong>
                </div>
                <div
                  className="effort-meter__dots"
                  role="img"
                  aria-label={t('Effort perçu {effort} sur 10, {label}', {
                    effort: run.perceivedEffort,
                    label: perceivedEffortLabel ?? '',
                  })}
                >
                  {Array.from({ length: 10 }, (_, index) => (
                    <i
                      key={index}
                      className={index < run.perceivedEffort! ? 'is-filled' : ''}
                      style={
                        index < run.perceivedEffort!
                          ? {
                              background:
                                run.perceivedEffort! >= 8
                                  ? '#ff6b4a'
                                  : run.perceivedEffort! >= 5
                                    ? '#ffb84d'
                                    : '#d4ff3f',
                            }
                          : undefined
                      }
                    />
                  ))}
                </div>
              </div>
            )}

            {run.gear && (
              <div className="detail-gear">
                <Tag size={15} aria-hidden="true" />
                <span>{t('Chaussures')}</span>
                <strong>{run.gear}</strong>
              </div>
            )}
          </section>

          {run.weather && (
            <section className="card detail-weather-card">
              <SectionHeader
                eyebrow={t('Conditions')}
                title={t('Météo de la sortie')}
                icon={WeatherIcon}
              />
              <div className="weather-now">
                <span className="weather-now__icon" aria-hidden="true">
                  <WeatherIcon size={28} />
                </span>
                <div>
                  <strong>{Math.round(run.weather.tempC)} °C</strong>
                  <span>{t(WEATHER_LABELS[run.weather.condition])}</span>
                </div>
              </div>
              <div className="weather-grid">
                <div>
                  <span>
                    <Thermometer size={14} aria-hidden="true" /> {t('Ressenti')}
                  </span>
                  <strong>{Math.round(run.weather.feelsLikeC)} °C</strong>
                </div>
                <div>
                  <span>
                    <Droplets size={14} aria-hidden="true" /> {t('Humidité')}
                  </span>
                  <strong>{formatPercent(run.weather.humidity)}</strong>
                </div>
                <div>
                  <span>
                    <Wind size={14} aria-hidden="true" /> {t('Vent')}
                  </span>
                  <strong>{Math.round(run.weather.windKmh)} km/h</strong>
                </div>
              </div>
            </section>
          )}

          {dynamicsRows.length > 0 && (
            <section className="card detail-dynamics-card">
              <SectionHeader eyebrow={t('Technique')} title={t('Dynamique de course')} icon={Award} />
              <dl className="dynamics-list">
                {dynamicsRows.map((row) => (
                  <div key={row.label}>
                    <dt>
                      <strong>{row.label}</strong>
                      <small>{row.hint}</small>
                    </dt>
                    <dd>{row.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </aside>
      </div>

      {(olderRun || newerRun) && (
        <nav className="detail-pager" aria-label={t('Naviguer entre les sorties')}>
          {olderRun ? (
            <RunNavCard run={olderRun} direction="previous" />
          ) : (
            <span className="detail-pager__spacer" aria-hidden="true" />
          )}
          {newerRun ? <RunNavCard run={newerRun} direction="next" /> : <span className="detail-pager__spacer" aria-hidden="true" />}
        </nav>
      )}
    </div>
  );
}
