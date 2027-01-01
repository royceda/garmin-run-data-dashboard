import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { addDays, isSameDay, isSameMonth } from 'date-fns';
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Footprints,
  Moon,
  RefreshCw,
  Sparkles,
  Sun,
  Target,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useI18n } from '../i18n';
import {
  addMonthsClamped,
  dayLabels,
  dayLetters,
  formatDayShort,
  formatMonthYear,
  formatWeekdayLong,
  formatWeekRange,
  getWeekStart,
  parseDate,
  startOfDay,
  startOfMonth,
  toISODate,
} from '../lib/dates';
import {
  formatDurationCompact,
  formatKm,
  formatPace,
} from '../lib/format';
import { RUN_TYPES } from '../lib/runMeta';
import { getWeekSummaries, runsInMonth, summarizeRuns, summarizeWeek } from '../lib/stats';
import { usePageTitle } from '../lib/usePageTitle';
import type { Activity, PlanSession } from '../types';
import { RunListRow } from '../components/RunItems';
import { RunTypeBadge } from '../components/RunTypeBadge';

type Translate = (key: string, vars?: Record<string, string | number>) => string;

function isoKey(date: Date): string {
  return toISODate(date);
}

function dayAriaLabel(date: Date, runs: Activity[], plans: PlanSession[], t: Translate): string {
  const parts = [formatWeekdayLong(date)];
  const formatDetail = (title: string, distanceKm: number) =>
    t('{title} {distance} kilomètres', { title, distance: formatKm(distanceKm) });
  if (runs.length > 0) {
    const details = runs.map((run) => formatDetail(run.title, run.distanceKm)).join(', ');
    parts.push(
      t('{count} sortie : {details}|{count} sorties : {details}', { count: runs.length, details }),
    );
  }
  if (plans.length > 0) {
    const details = plans.map((plan) => formatDetail(plan.title, plan.distanceKm)).join(', ');
    parts.push(t('prévu : {details}', { details }));
  }
  if (runs.length === 0 && plans.length === 0) parts.push(t('repos'));
  return parts.join(' — ');
}

export function CalendarPage() {
  const { t, lang } = useI18n();
  usePageTitle(t('Calendrier'));
  const { activities, source, demoPlan, goalKm, refresh } = useApp();

  // Re-evaluated on every mount (route change); the dashboard does the same.
  const anchor = useMemo(() => new Date(), []);
  const today = useMemo(() => startOfDay(anchor), [anchor]);
  const [monthDate, setMonthDate] = useState<Date>(() => startOfMonth(anchor));
  const [selectedDate, setSelectedDate] = useState<Date>(() => today);

  const plannedSessions = source === 'demo' ? demoPlan : [];
  const activePlans = useMemo(() => {
    const visible = plannedSessions.filter((session) => parseDate(session.date) >= today);
    if (visible.length === 0) return [];
    const nextDate = startOfDay(parseDate(visible[0].date));
    return visible.filter((session) => isSameDay(parseDate(session.date), nextDate));
  }, [plannedSessions, today]);

  const days = useMemo(() => {
    const grid: Date[] = [];
    const firstOfMonth = startOfMonth(monthDate);
    const mondayOffset = (firstOfMonth.getDay() + 6) % 7;
    const gridStart = addDays(firstOfMonth, -mondayOffset);
    for (let i = 0; i < 42; i += 1) grid.push(addDays(gridStart, i));
    return grid;
  }, [monthDate]);

  const runsByDay = useMemo(() => {
    const map = new Map<string, Activity[]>();
    for (const run of activities) {
      const key = isoKey(parseDate(run.date));
      const bucket = map.get(key);
      if (bucket) bucket.push(run);
      else map.set(key, [run]);
    }
    for (const bucket of map.values()) bucket.sort((a, b) => a.date.localeCompare(b.date));
    return map;
  }, [activities]);

  const plansByDay = useMemo(() => {
    const map = new Map<string, PlanSession[]>();
    for (const session of plannedSessions) {
      const key = isoKey(parseDate(session.date));
      const bucket = map.get(key);
      if (bucket) bucket.push(session);
      else map.set(key, [session]);
    }
    return map;
  }, [plannedSessions]);

  const monthRuns = useMemo(() => runsInMonth(activities, monthDate), [activities, monthDate]);
  const monthTotals = useMemo(() => summarizeRuns(monthRuns), [monthRuns]);

  const selectedKey = isoKey(selectedDate);
  const selectedRuns = runsByDay.get(selectedKey) ?? [];
  const selectedPlans = plansByDay.get(selectedKey) ?? [];
  const selectedTotals = useMemo(() => summarizeRuns(selectedRuns), [selectedRuns]);
  const selectedWeekStart = useMemo(() => getWeekStart(selectedDate), [selectedDate]);
  const selectedWeek = useMemo(
    () => summarizeWeek(activities, selectedWeekStart),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activities, selectedWeekStart, lang],
  );

  const weeksWithRuns = useMemo(() => {
    const summaries = getWeekSummaries(activities, today, 16);
    return new Set(summaries.filter((week) => week.runCount > 0).map((week) => week.weekKey));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activities, today, lang]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const weekdayLabels = useMemo(() => dayLabels(), [lang]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const weekdayLetters = useMemo(() => dayLetters(), [lang]);

  const monthHasRuns = monthTotals.runCount > 0;
  const selectedIsToday = isSameDay(selectedDate, today);
  const weekGoalPercent =
    goalKm > 0 ? Math.min(100, Math.round((selectedWeek.distanceKm / goalKm) * 100)) : 0;

  // Data range indicator
  const activityDates = useMemo(() =>
    activities.map((a) => parseDate(a.date)).filter((d): d is Date => d instanceof Date),
    [activities]
  );
  const dataRange = useMemo(() => {
    if (activityDates.length === 0) return null;
    const sorted = [...activityDates].sort((a, b) => a.getTime() - b.getTime());
    return { earliest: sorted[0], latest: sorted[sorted.length - 1] };
  }, [activityDates]);

  const isMonthInDataRange = dataRange
    ? monthDate >= startOfMonth(dataRange.earliest) && monthDate <= startOfMonth(dataRange.latest)
    : true;

  const goToMonth = (offset: number) => {
    setMonthDate((current) => addMonthsClamped(current, offset));
  };

  const goToToday = () => {
    setMonthDate(startOfMonth(today));
    setSelectedDate(today);
  };

  const selectDay = (day: Date) => {
    setSelectedDate(day);
    if (!isSameMonth(day, monthDate)) setMonthDate(startOfMonth(day));
  };

  const weekStripDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(selectedWeekStart, i)),
    [selectedWeekStart],
  );

  const heading = t('Votre {word} de course.');
  const [headingBefore, headingAfter = ''] = heading.split('{word}');

  return (
    <div className="page calendar-page">
      <header className="page-head calendar-head">
        <div>
          <p className="eyebrow eyebrow--accent">
            <span className="pulse-dot" aria-hidden="true" />
            {t('Vue mensuelle')}
          </p>
          <h1 className="page-title">
            {headingBefore}
            <span className="text-gradient">{t('calendrier')}</span>
            {headingAfter}
          </h1>
          <p className="page-subtitle">
            {t(
              'Repérez vos jours de sortie, visualisez les séances prévues et cliquez sur une date pour revivre la journée.',
            )}
          </p>
        </div>

        <div className="calendar-actions">
          <button
            type="button"
            className="btn btn--soft btn--sm"
            onClick={() => void refresh?.()}
            title={t('Actualiser les données')}
          >
            <RefreshCw size={16} aria-hidden="true" />
            {t('Actualiser')}
          </button>
        </div>

        <div className="calendar-head__nav card" role="group" aria-label={t('Changer de mois')}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => goToMonth(-1)}
            aria-label={t('Mois précédent')}
          >
            <ChevronLeft size={19} aria-hidden="true" />
          </button>
          <div className="calendar-head__month" aria-live="polite">
            <strong>{formatMonthYear(monthDate)}</strong>
            <small>
              {monthHasRuns
                ? t('{count} sortie · {distance} km|{count} sorties · {distance} km', {
                    count: monthTotals.runCount,
                    distance: formatKm(monthTotals.distanceKm),
                  })
                : t('Aucune sortie ce mois-ci')}
            </small>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={() => goToMonth(1)}
            aria-label={t('Mois suivant')}
          >
            <ChevronRight size={19} aria-hidden="true" />
          </button>
          <button type="button" className="btn btn--soft btn--sm calendar-head__today" onClick={goToToday}>
            {t('Aujourd’hui')}
          </button>
        </div>

        {dataRange && !isMonthInDataRange && (
          <div className="calendar-head__range-hint card" role="status" aria-live="polite">
            <CalendarDays size={14} aria-hidden="true" />
            <span>
              {t('Ce mois est en dehors de la période disponible.')}
              {' '}
              <strong>
                {t('Données du {start} au {end}', {
                  start: formatMonthYear(dataRange.earliest),
                  end: formatMonthYear(dataRange.latest),
                })}
              </strong>
              {' '}
              {t('Synchronisez Garmin pour tenter de récupérer plus d\'historique.')}
            </span>
          </div>
        )}
      </header>

      <div className="calendar-layout">
        <section
          className="calendar-board card"
          aria-label={t('Calendrier de {month}', { month: formatMonthYear(monthDate) })}
        >
          <div className="calendar-board__legend">
            <span>
              <i className="calendar-legend-dot calendar-legend-dot--run" aria-hidden="true" />
              {t('Sortie effectuée')}
            </span>
            <span>
              <i className="calendar-legend-dot calendar-legend-dot--plan" aria-hidden="true" />
              {t('Séance prévue')}
            </span>
            <span>
              <i className="calendar-legend-dot calendar-legend-dot--today" aria-hidden="true" />
              {t('Aujourd’hui')}
            </span>
            <span className="calendar-board__hint">
              <Sparkles size={13} aria-hidden="true" />{' '}
              {t('Astuce : cliquez sur un jour pour voir le détail')}
            </span>
          </div>

          <div className="calendar-weekdays" aria-hidden="true">
            {weekdayLabels.map((label, index) => (
              <span key={label} className={index >= 5 ? 'is-weekend' : ''}>
                {label}
              </span>
            ))}
          </div>

          <div className="calendar-grid" role="group" aria-label={t('Jours du mois')}>
            {days.map((day) => {
              const key = isoKey(day);
              const runs = runsByDay.get(key) ?? [];
              const plans = plansByDay.get(key) ?? [];
              const inMonth = isSameMonth(day, monthDate);
              const isToday = isSameDay(day, today);
              const isSelected = isSameDay(day, selectedDate);
              const isWeekend = day.getDay() === 0 || day.getDay() === 6;
              const isFuture = day.getTime() > today.getTime();
              const distance = runs.reduce((sum, run) => sum + run.distanceKm, 0);
              const hasPlanned = plans.length > 0;

              return (
                <button
                  key={key}
                  type="button"
                  className={[
                    'cal-cell',
                    inMonth ? '' : 'is-outside',
                    isToday ? 'is-today' : '',
                    isSelected ? 'is-selected' : '',
                    isWeekend ? 'is-weekend' : '',
                    isFuture ? 'is-future' : '',
                    runs.length > 0 ? 'has-runs' : '',
                    hasPlanned ? 'has-plan' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => selectDay(day)}
                  aria-pressed={isSelected}
                  aria-label={dayAriaLabel(day, runs, plans, t)}
                >
                  <span className="cal-cell__head">
                    <span className="cal-cell__number">{day.getDate()}</span>
                    {isToday && <span className="cal-cell__today-tag">{t('Auj.')}</span>}
                    {runs.length > 0 && (
                      <span className="cal-cell__distance" aria-hidden="true">
                        {formatKm(distance)} km
                      </span>
                    )}
                  </span>

                  <span className="cal-cell__pills" aria-hidden="true">
                    {runs.map((run) => {
                      const meta = RUN_TYPES[run.type];
                      const Icon = meta.icon;
                      return (
                        <span
                          key={run.id}
                          className="cal-pill"
                          style={{ ['--pill-color' as string]: meta.color }}
                        >
                          <Icon size={11} aria-hidden="true" />
                          <span className="cal-pill__title">{run.title}</span>
                        </span>
                      );
                    })}
                    {plans.map((plan) => {
                      const meta = RUN_TYPES[plan.type];
                      const Icon = meta.icon;
                      return (
                        <span
                          key={plan.id}
                          className="cal-pill cal-pill--planned"
                          style={{ ['--pill-color' as string]: meta.color }}
                        >
                          <Icon size={11} aria-hidden="true" />
                          <span className="cal-pill__title">
                            {t('Prévu · {type}', { type: t(meta.label) })}
                          </span>
                        </span>
                      );
                    })}
                  </span>

                  {runs.length > 0 && (
                    <span className="cal-cell__dots" aria-hidden="true">
                      {runs.slice(0, 4).map((run) => (
                        <i
                          key={run.id}
                          style={{ background: RUN_TYPES[run.type].color }}
                          className="cal-dot"
                        />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {!monthHasRuns && (
            <div className="calendar-board__empty">
              <CalendarDays size={18} aria-hidden="true" />
              <span>
                {t('Aucune sortie enregistrée en {month}.', { month: formatMonthYear(monthDate) })}{' '}
                {source === 'garmin'
                  ? t('Synchronisez Garmin pour récupérer les activités récentes.')
                  : t('Feuilletez les mois précédents pour retrouver vos sorties.')}
              </span>
            </div>
          )}
        </section>

        <aside className="calendar-side" aria-label={t('Détail du jour sélectionné')}>
          <section className="card day-panel">
            <header className="day-panel__head">
              <div>
                <p className="eyebrow">{t('Jour sélectionné')}</p>
                <h2>{formatWeekdayLong(selectedDate)}</h2>
              </div>
              {selectedIsToday ? (
                <span className="tag tag--lime">
                  <Sun size={13} aria-hidden="true" /> {t('Aujourd’hui')}
                </span>
              ) : (
                <span className="tag tag--neutral">
                  {selectedDate.getTime() > today.getTime() ? t('À venir') : t('Passé')}
                </span>
              )}
            </header>

            {selectedRuns.length > 0 ? (
              <>
                <div className="day-panel__totals">
                  <div>
                    <span>{t('Distance')}</span>
                    <strong>{formatKm(selectedTotals.distanceKm)} km</strong>
                  </div>
                  <div>
                    <span>{t('Temps')}</span>
                    <strong>{formatDurationCompact(selectedTotals.durationSec)}</strong>
                  </div>
                  <div>
                    <span>{t('Allure')}</span>
                    <strong>
                      {selectedTotals.paceSec != null ? `${formatPace(selectedTotals.paceSec)} /km` : '—'}
                    </strong>
                  </div>
                </div>
                <div className="day-panel__runs">
                  {selectedRuns.map((run) => (
                    <RunListRow key={run.id} run={run} showDate={false} />
                  ))}
                </div>
              </>
            ) : selectedPlans.length > 0 ? (
              <div className="day-panel__plan-only">
                <span className="empty-block__icon" aria-hidden="true">
                  <Target size={22} />
                </span>
                <h3>{t('Séance prévue, pas encore courue')}</h3>
                <p>{t('Voici ce qui vous attend. Elle apparaîtra ici dès qu’elle sera enregistrée.')}</p>
              </div>
            ) : (
              <div className="day-panel__rest">
                <span className="day-panel__rest-icon" aria-hidden="true">
                  <Moon size={22} />
                </span>
                <div>
                  <h3>{selectedIsToday ? t('Journée sans sortie') : t('Jour de repos')}</h3>
                  <p>
                    {selectedDate.getTime() > today.getTime()
                      ? t('Rien de prévu pour l’instant. La récupération fait aussi partie de l’entraînement.')
                      : t('Aucune activité enregistrée ce jour-là. Étirements, marche ou sommeil : le corps assimile.')}
                  </p>
                </div>
              </div>
            )}

            {selectedPlans.length > 0 && (
              <div className="day-panel__plans">
                <p className="day-panel__section-label">{t('Séances prévues')}</p>
                {selectedPlans.map((plan) => (
                  <article key={plan.id} className="plan-card">
                    <div className="plan-card__top">
                      <RunTypeBadge type={plan.type} size="sm" />
                      <span className="plan-card__time">
                        <Clock size={13} aria-hidden="true" /> {plan.time}
                      </span>
                    </div>
                    <h3>{plan.title}</h3>
                    <strong className="plan-card__distance">{formatKm(plan.distanceKm)} km</strong>
                    <p>{plan.description}</p>
                  </article>
                ))}
              </div>
            )}

            {activePlans.length > 0 && selectedPlans.length === 0 && (
              <div className="day-panel__next">
                <p className="day-panel__section-label">
                  <Sparkles size={13} aria-hidden="true" /> {t('Prochaine séance prévue')}
                </p>
                {activePlans.map((plan) => {
                  const date = parseDate(plan.date);
                  const meta = RUN_TYPES[plan.type];
                  return (
                    <div key={plan.id} className="next-plan" style={{ ['--pill-color' as string]: meta.color }}>
                      <RunTypeBadge type={plan.type} iconOnly size="sm" />
                      <div>
                        <span>
                          {formatDayShort(date)} · {plan.time}
                        </span>
                        <strong>
                          {t('{title} · {distance} km', {
                            title: plan.title,
                            distance: formatKm(plan.distanceKm),
                          })}
                        </strong>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="card week-panel" aria-label={t('Résumé de la semaine sélectionnée')}>
            <header className="week-panel__head">
              <div>
                <p className="eyebrow">{t('Semaine sélectionnée')}</p>
                <h2>{formatWeekRange(selectedWeekStart)}</h2>
              </div>
              <Footprints size={18} aria-hidden="true" className="week-panel__icon" />
            </header>

            <div className="week-strip" role="group" aria-label={t('Jours de la semaine')}>
              {weekStripDays.map((day, index) => {
                const runs = runsByDay.get(isoKey(day)) ?? [];
                const plans = plansByDay.get(isoKey(day)) ?? [];
                const isSelected = isSameDay(day, selectedDate);
                const isToday = isSameDay(day, today);
                const weekdayLong = formatWeekdayLong(day);
                return (
                  <button
                    key={isoKey(day)}
                    type="button"
                    className={`week-strip__day ${isSelected ? 'is-selected' : ''} ${isToday ? 'is-today' : ''} ${
                      runs.length > 0 ? 'has-run' : ''
                    }`}
                    onClick={() => selectDay(day)}
                    aria-pressed={isSelected}
                    aria-label={
                      runs.length > 0
                        ? t('{weekday}, {distance} km', {
                            weekday: weekdayLong,
                            distance: formatKm(runs.reduce((sum, run) => sum + run.distanceKm, 0)),
                          })
                        : plans.length > 0
                          ? t('{weekday}, séance prévue', { weekday: weekdayLong })
                          : t('{weekday}, repos', { weekday: weekdayLong })
                    }
                  >
                    <span>{weekdayLetters[index]}</span>
                    <strong>{day.getDate()}</strong>
                    <i
                      className={`week-strip__dot ${plans.length > 0 && runs.length === 0 ? 'is-plan' : ''}`}
                      style={
                        runs.length > 0
                          ? { background: RUN_TYPES[runs[0].type].color }
                          : plans.length > 0
                            ? { background: RUN_TYPES[plans[0].type].color }
                            : undefined
                      }
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>

            <div className="week-panel__progress">
              <div className="week-panel__progress-head">
                <span>
                  {t('{count} sortie · {distance} km|{count} sorties · {distance} km', {
                    count: selectedWeek.runCount,
                    distance: formatKm(selectedWeek.distanceKm),
                  })}
                </span>
                <strong>{t('Objectif {goal} km', { goal: goalKm })}</strong>
              </div>
              <div className="progress-bar progress-bar--slim">
                <span
                  className={`progress-bar__fill ${selectedWeek.distanceKm >= goalKm && selectedWeek.runCount > 0 ? 'is-complete' : ''}`}
                  style={{ width: `${weekGoalPercent}%` }}
                />
              </div>
            </div>

            <Link
              to={
                weeksWithRuns.has(toISODate(selectedWeekStart))
                  ? `/?week=${toISODate(selectedWeekStart)}`
                  : '/'
              }
              className="btn btn--soft btn--sm week-panel__cta"
            >
              {t('Ouvrir la semaine dans le tableau de bord')} <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}