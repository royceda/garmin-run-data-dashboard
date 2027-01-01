import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, ChevronRight, MapPin, Mountain, Timer } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { Activity } from '../types';
import { useI18n } from '../i18n';
import { formatDayShort, formatTime, parseDate } from '../lib/dates';
import { formatClock, formatDurationCompact, formatKm, formatPace } from '../lib/format';
import { RUN_TYPES } from '../lib/runMeta';
import { RouteThumb } from './RouteThumb';
import { RunTypeBadge } from './RunTypeBadge';

interface RunRowProps {
  run: Activity;
  showDate?: boolean;
}

/** Compact, clickable row used on the dashboard and in side panels. */
export function RunListRow({ run, showDate = true }: RunRowProps) {
  const { t } = useI18n();
  const meta = RUN_TYPES[run.type];
  const date = parseDate(run.date);
  const style = { '--type-color': meta.color } as CSSProperties;

  return (
    <Link to={`/activities/${encodeURIComponent(run.id)}`} className="run-row" style={style}>
      <RunTypeBadge type={run.type} iconOnly />
      <div className="run-row__main">
        <span className="run-row__meta">
          {showDate ? `${formatDayShort(date)} · ${formatTime(date)}` : formatTime(date)}
          <span className="run-row__sep" aria-hidden="true">
            ·
          </span>
          {run.location}
        </span>
        <h3 className="run-row__title">{run.title}</h3>
      </div>
      <RouteThumb points={run.route} className="run-row__thumb" color={meta.color} strokeWidth={2.4} />
      <div className="run-row__stats">
        <div className="run-row__stat">
          <strong>{formatKm(run.distanceKm)}</strong>
          <span>{t('km')}</span>
        </div>
        <div className="run-row__stat">
          <strong>{formatPace(run.paceSec)}</strong>
          <span>{t('/km')}</span>
        </div>
        <div className="run-row__stat run-row__stat--hr">
          <strong>{run.avgHr || '—'}</strong>
          <span>{t('bpm')}</span>
        </div>
      </div>
      <ArrowUpRight size={18} className="run-row__arrow" aria-hidden="true" />
    </Link>
  );
}

/** Table-style row used in the "Liste" view of the activities page. */
export function RunTableRow({ run }: { run: Activity }) {
  const { t } = useI18n();
  const meta = RUN_TYPES[run.type];
  const date = parseDate(run.date);
  const style = { '--type-color': meta.color } as CSSProperties;

  return (
    <Link to={`/activities/${encodeURIComponent(run.id)}`} className="run-table-row" style={style}>
      <div className="run-table-row__identity">
        <RunTypeBadge type={run.type} iconOnly size="sm" />
        <div>
          <h3>{run.title}</h3>
          <p>
            {formatDayShort(date)} · {formatTime(date)}
            <span className="run-table-row__dot" aria-hidden="true">
              ·
            </span>
            {run.location}
          </p>
        </div>
      </div>
      <RouteThumb points={run.route} className="run-table-row__thumb" color={meta.color} strokeWidth={2.2} />
      <div className="run-table-row__stat">
        <span className="run-table-row__label">{t('Distance')}</span>
        <strong>{formatKm(run.distanceKm)} {t('km')}</strong>
      </div>
      <div className="run-table-row__stat">
        <span className="run-table-row__label">{t('Allure')}</span>
        <strong>{formatPace(run.paceSec)} {t('/km')}</strong>
      </div>
      <div className="run-table-row__stat">
        <span className="run-table-row__label">{t('FC moy.')}</span>
        <strong>{run.avgHr || '—'} {t('bpm')}</strong>
      </div>
      <div className="run-table-row__stat">
        <span className="run-table-row__label">{t('Dénivelé')}</span>
        <strong>{run.elevationGain} m</strong>
      </div>
      <span className="run-table-row__chevron" aria-hidden="true">
        <ChevronRight size={18} />
      </span>
    </Link>
  );
}

/** Rich card used in the "Cartes" view of the activities page. */
export function RunCard({ run }: { run: Activity }) {
  const { t } = useI18n();
  const meta = RUN_TYPES[run.type];
  const date = parseDate(run.date);
  const style = { '--type-color': meta.color, '--type-soft': meta.soft } as CSSProperties;

  return (
    <Link to={`/activities/${encodeURIComponent(run.id)}`} className="run-card" style={style}>
      <div className="run-card__visual">
        <div className="run-card__visual-top">
          <RunTypeBadge type={run.type} size="sm" />
          <span className="run-card__date">{formatDayShort(date)}</span>
        </div>
        <RouteThumb points={run.route} className="run-card__route" color={meta.color} strokeWidth={2.8} glow showMarkers />
        <span className="run-card__location">
          <MapPin size={13} aria-hidden="true" />
          {run.location}
        </span>
      </div>
      <div className="run-card__body">
        <h3 className="run-card__title">{run.title}</h3>
        <div className="run-card__metrics">
          <div>
            <span>{t('Distance')}</span>
            <strong>
              {formatKm(run.distanceKm)}
              <small> {t('km')}</small>
            </strong>
          </div>
          <div>
            <span>{t('Allure')}</span>
            <strong>
              {formatPace(run.paceSec)}
              <small> {t('/km')}</small>
            </strong>
          </div>
          <div>
            <span>{t('FC moy.')}</span>
            <strong>
              {run.avgHr || '—'}
              <small> {t('bpm')}</small>
            </strong>
          </div>
        </div>
        <div className="run-card__footer">
          <span>
            <Mountain size={13} aria-hidden="true" /> {t('{elevation} m D+', { elevation: run.elevationGain })}
          </span>
          <span>
            <Timer size={13} aria-hidden="true" /> {formatDurationCompact(run.durationSec)}
          </span>
          <span className="run-card__cta">
            {t('Détails')} <ArrowRight size={14} aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}

/** Previous / next navigation block on the detail page. */
export function RunNavCard({ run, direction }: { run: Activity; direction: 'previous' | 'next' }) {
  const { t } = useI18n();
  const meta = RUN_TYPES[run.type];
  const date = parseDate(run.date);
  return (
    <Link
      to={`/activities/${encodeURIComponent(run.id)}`}
      className={`run-nav-card run-nav-card--${direction}`}
      style={{ '--type-color': meta.color } as CSSProperties}
    >
      {direction === 'previous' && <ArrowRight size={17} className="run-nav-card__icon run-nav-card__icon--flip" aria-hidden="true" />}
      <div>
        <span>{direction === 'previous' ? t('Sortie précédente') : t('Sortie suivante')}</span>
        <strong>{run.title}</strong>
        <small>
          {formatDayShort(date)} · {formatClock(run.durationSec)} · {formatKm(run.distanceKm)} {t('km')}
        </small>
      </div>
      {direction === 'next' && <ArrowRight size={17} className="run-nav-card__icon" aria-hidden="true" />}
    </Link>
  );
}
