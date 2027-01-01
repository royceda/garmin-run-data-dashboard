import { useMemo } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { addDays, addMonths, addWeeks, isSameDay, isSameMonth, isValid, parseISO } from 'date-fns';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Gauge,
  HeartPulse,
  Minus,
  Pencil,
  Route as RouteIcon,
  Sparkles,
  Target,
  Timer,
  Trophy,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { tr, useI18n } from '../i18n';
import { buildCurrentWeekPlan } from '../lib/demoData';
import {
  formatDayShort,
  formatMonthYear,
  formatWeekRange,
  getISODateWeekStart,
  getWeekStart,
  parseDate,
  startOfMonth,
  toISODate,
  formatTime,
} from '../lib/dates';
import {
  formatDurationCompact,
  formatKm,
  formatPace,
  formatSignedPercent,
} from '../lib/format';
import { RUN_TYPES } from '../lib/runMeta';
import { usePageTitle } from '../lib/usePageTitle';
import {
  aggregateHrZones,
  buildMonthDailyBars,
  buildRunTypeBreakdown,
  buildWeeklyBars,
  buildYearMonthlyBars,
  compareMonthToPrevious,
  compareWeekToPrevious,
  compareYearToPrevious,
  fastestRun,
  getAvailableYears,
  getMonthSummaries,
  getWeekSummaries,
  longestRun,
  summarizeMonth,
  summarizeWeek,
  summarizeYear,
  type HrZoneSlice,
  type PeriodBar,
  type PeriodComparison,
  type RunTypeBreakdownItem,
} from '../lib/stats';
import type { Activity, PlanSession, WeekSummary } from '../types';
import { GoalRing } from '../components/GoalRing';
import { RunListRow } from '../components/RunItems';
import { RunTypeBadge } from '../components/RunTypeBadge';
import { Sparkline } from '../components/Sparkline';
import {
  HrZonesDonut,
  PeriodBarsChart,
  TrainingTrendChart,
  WeeklyBarsChart,
} from '../components/charts';

interface OutletContext {
  openGoalModal: () => void;
}

type PeriodView = 'week' | 'month' | 'year';
type PeriodMode = 'month' | 'year';
type Tone = 'good' | 'bad' | 'neutral';
type Direction = 'up' | 'down' | 'flat';

const PERIOD_OPTIONS: Array<{ value: PeriodView; label: string }> = [
  { value: 'week', label: 'Semaine' },
  { value: 'month', label: 'Mois' },
  { value: 'year', label: 'Année' },
];

interface DeltaView {
  label: string;
  tone: Tone;
  direction: Direction;
}

function greetingFor(hour: number): string {
  if (hour < 6) return tr('Bonne nuit');
  if (hour < 12) return tr('Bonjour');
  if (hour < 18) return tr('Bon après-midi');
  return tr('Bonsoir');
}

function DeltaChip({ view }: { view: DeltaView }) {
  const Icon = view.direction === 'up' ? ArrowUpRight : view.direction === 'down' ? ArrowDownRight : Minus;
  return (
    <span className={`delta-chip delta-chip--${view.tone}`}>
      <Icon size={13} aria-hidden="true" />
      {view.label}
    </span>
  );
}

function percentDelta(value: number | null, upIsGood: boolean): DeltaView {
  if (value == null) return { label: '—', tone: 'neutral', direction: 'flat' };
  if (Math.abs(value) < 0.5) return { label: tr('stable'), tone: 'neutral', direction: 'flat' };
  const direction: Direction = value > 0 ? 'up' : 'down';
  const good = value > 0 === upIsGood;
  return {
    label: formatSignedPercent(value),
    tone: good ? 'good' : 'bad',
    direction,
  };
}

function valueDelta(value: number | null, unit: string, lowerIsGood: boolean): DeltaView {
  if (value == null) return { label: '—', tone: 'neutral', direction: 'flat' };
  const rounded = Math.round(value);
  if (rounded === 0) return { label: tr('stable'), tone: 'neutral', direction: 'flat' };
  const direction: Direction = rounded > 0 ? 'up' : 'down';
  const good = rounded > 0 !== lowerIsGood;
  return {
    label: `${rounded > 0 ? '+' : '−'}${Math.abs(rounded)}${unit}`,
    tone: good ? 'good' : 'bad',
    direction,
  };
}

interface KpiCardProps {
  icon: typeof RouteIcon;
  label: string;
  value: string;
  unit: string;
  delta: DeltaView;
  deltaLabel: string;
  sparkValues: number[];
  color: string;
  soft: string;
}

function KpiCard({
  icon: Icon,
  label,
  value,
  unit,
  delta,
  deltaLabel,
  sparkValues,
  color,
  soft,
}: KpiCardProps) {
  return (
    <article className="kpi-card card">
      <div className="kpi-card__top">
        <span className="kpi-card__icon" style={{ background: soft, color }}>
          <Icon size={18} aria-hidden="true" />
        </span>
        <span className="kpi-card__delta-wrap" title={deltaLabel}>
          <DeltaChip view={delta} />
        </span>
      </div>
      <div className="kpi-card__body">
        <span className="kpi-card__label">{label}</span>
        <div className="kpi-card__value">
          {value}
          <small>{unit}</small>
        </div>
        <span className="kpi-card__sub">{deltaLabel}</span>
      </div>
      {sparkValues.length > 1 && (
        <Sparkline values={sparkValues} color={color} width={92} height={36} className="kpi-card__spark" />
      )}
    </article>
  );
}

// ── Month / year dataset ──────────────────────────────────────────────────

interface PeriodDataset {
  mode: PeriodMode;
  runs: Activity[];
  distanceKm: number;
  durationSec: number;
  paceSec: number | null;
  avgHr: number | null;
  runCount: number;
  comparison: PeriodComparison;
  goal: number;
  remainingKm: number;
  goalReached: boolean;
  progressPercent: number;
  goalMessage: string;
  goalEyebrow: string;
  goalUnitNoun: string;
  isCurrent: boolean;
  bars: PeriodBar[];
  chartHead: string;
  chartAria: string;
  zones: HrZoneSlice[];
  zonesSubtitle: string;
  breakdown: RunTypeBreakdownItem[];
  breakdownSubtitle: string;
  sparkDistance: number[];
  sparkDuration: number[];
  sparkPace: number[];
  sparkHr: number[];
  runsTitle: string;
  runsEmpty: string;
  allRunsLabel: string;
  insightMessage: string;
  deltaSub: string;
  footnoteRange: string;
}

function buildPeriodInsight(mode: PeriodMode, runs: Activity[], longest: Activity | null, goalReached: boolean): string {
  if (runs.length === 0) {
    return mode === 'month'
      ? tr('Aucune sortie sur ce mois. Un footing facile de 25 minutes suffit à relancer la dynamique.')
      : tr('Aucune sortie sur cette année. Chaque semaine compte : commencez par deux footings faciles.');
  }
  if (goalReached) {
    return mode === 'month'
      ? tr('Objectif mensuel validé ! La régularité paie : gardez une semaine sur quatre plus légère pour bien récupérer.')
      : tr('Objectif annuel atteint ! Une année de constance remarquable : pensez à programmer une semaine de récupération.');
  }
  if (longest && longest.distanceKm >= (mode === 'month' ? 16 : 20)) {
    return tr('La sortie longue a porté votre période. Hydratez-vous régulièrement et soignez les étirements.');
  }
  if (runs.some((run) => run.type === 'fractionne')) {
    return tr('Belle alternance entre endurance et intensité. Laissez 48 heures entre deux séances exigeantes.');
  }
  return mode === 'month'
    ? tr('Mois bien équilibré. Terminez chaque footing par quelques lignes droites pour entretenir la foulée.')
    : tr('Année solide et régulière. Variez parcours et allures pour continuer à progresser sans vous blesser.');
}

function makeGoalMessage(
  mode: PeriodMode,
  runCount: number,
  goalReached: boolean,
  isCurrent: boolean,
  remainingKm: number,
): string {
  if (runCount === 0) {
    return mode === 'month'
      ? tr('Aucune sortie enregistrée sur ce mois.')
      : tr('Aucune sortie enregistrée sur cette année.');
  }
  if (goalReached) {
    return mode === 'month'
      ? tr('Objectif mensuel atteint, belle régularité !')
      : tr('Objectif annuel atteint, belle régularité !');
  }
  if (isCurrent) {
    return mode === 'month'
      ? tr('Plus que {km} km pour valider votre objectif mensuel.', { km: formatKm(remainingKm) })
      : tr('Plus que {km} km pour valider votre objectif annuel.', { km: formatKm(remainingKm) });
  }
  return mode === 'month'
    ? tr('Il manquait {km} km pour atteindre l’objectif mensuel.', { km: formatKm(remainingKm) })
    : tr('Il manquait {km} km pour atteindre l’objectif annuel.', { km: formatKm(remainingKm) });
}

// ── Page ──────────────────────────────────────────────────────────────────

export function DashboardPage() {
  const { lang, t } = useI18n();
  usePageTitle(t('Tableau de bord'));
  const {
    activities,
    source,
    goalKm,
    runnerName,
    onboardingDismissed,
    dismissOnboarding,
    openHelp,
    demoPlan,
    apiStatus,
    modeReason,
  } = useApp();
  const { openGoalModal } = useOutletContext<OutletContext>();
  const [searchParams, setSearchParams] = useSearchParams();

  // `new Date()` is intentional: the page re-evaluates "today" on navigation.
  const today = useMemo(() => new Date(), []);
  const currentWeekStart = useMemo(() => getWeekStart(today), [today]);

  const paramsView = searchParams.get('view');
  const view: PeriodView = paramsView === 'month' ? 'month' : paramsView === 'year' ? 'year' : 'week';
  const isWeekView = view === 'week';

  // ── Selected week ──
  const weekParam = searchParams.get('week');
  const selectedWeekStart = useMemo(() => {
    if (!weekParam) return currentWeekStart;
    return getISODateWeekStart(weekParam);
  }, [weekParam, currentWeekStart]);

  // ── Selected month ──
  const currentMonthStart = useMemo(() => startOfMonth(today), [today]);
  const monthParam = searchParams.get('month');
  const selectedMonthStart = useMemo(() => {
    if (!monthParam) return currentMonthStart;
    const parsed = parseISO(`${monthParam}-01`);
    return isValid(parsed) ? startOfMonth(parsed) : currentMonthStart;
  }, [monthParam, currentMonthStart]);

  // ── Selected year ──
  const currentYear = today.getFullYear();
  const yearParam = searchParams.get('year');
  const selectedYear = useMemo(() => {
    if (!yearParam) return currentYear;
    const parsed = Number.parseInt(yearParam, 10);
    return Number.isFinite(parsed) && parsed > 2000 && parsed < 2100 ? parsed : currentYear;
  }, [yearParam, currentYear]);

  // ── Week data ──
  const allWeeks = useMemo(() => getWeekSummaries(activities, today, 12), [activities, today, lang]);
  const oldestWeekStart = allWeeks[0]?.weekStart ?? currentWeekStart;
  const isCurrentWeek = isSameDay(selectedWeekStart, currentWeekStart);
  const isBeforeOldest = selectedWeekStart.getTime() <= oldestWeekStart.getTime();

  const week = useMemo(() => summarizeWeek(activities, selectedWeekStart), [activities, selectedWeekStart, lang]);
  const comparison = useMemo(
    () => compareWeekToPrevious(activities, selectedWeekStart, today),
    [activities, selectedWeekStart, today],
  );
  const zoneSlices = useMemo(() => aggregateHrZones(week.runs), [week.runs, lang]);
  const currentWeekPlan = useMemo(() => buildCurrentWeekPlan(today), [today]);
  const bars = useMemo(
    () =>
      buildWeeklyBars(
        selectedWeekStart,
        week.runs,
        source === 'demo' && isCurrentWeek ? currentWeekPlan : [],
        today,
      ),
    [selectedWeekStart, week.runs, source, isCurrentWeek, currentWeekPlan, today, lang],
  );

  const trendWeeks = useMemo<WeekSummary[]>(() => {
    if (allWeeks.length === 0) return [];
    const selectedIndex = allWeeks.findIndex((item) => item.weekKey === week.weekKey);
    const lastIndex = allWeeks.length - 1;
    const windowEnd = selectedIndex < 0 ? lastIndex : Math.min(lastIndex, Math.max(selectedIndex, 7));
    const windowStart = Math.max(0, windowEnd - 7);
    return allWeeks.slice(windowStart, windowEnd + 1);
  }, [allWeeks, week.weekKey]);

  // ── Month data ──
  const monthSummary = useMemo(
    () => summarizeMonth(activities, selectedMonthStart),
    [activities, selectedMonthStart, lang],
  );
  const monthComparison = useMemo(
    () => compareMonthToPrevious(activities, selectedMonthStart, today),
    [activities, selectedMonthStart, today],
  );
  const isCurrentMonth = isSameMonth(selectedMonthStart, today);
  const oldestMonthStart = useMemo(() => {
    if (activities.length === 0) return currentMonthStart;
    let oldest = startOfMonth(new Date(activities[0].date));
    for (const run of activities) {
      const month = startOfMonth(new Date(run.date));
      if (month.getTime() < oldest.getTime()) oldest = month;
    }
    return oldest;
  }, [activities, currentMonthStart]);
  const monthBars = useMemo(
    () =>
      buildMonthDailyBars(
        selectedMonthStart,
        monthSummary.runs,
        source === 'demo' && isCurrentMonth ? demoPlan : [],
        today,
      ),
    [selectedMonthStart, monthSummary.runs, source, isCurrentMonth, demoPlan, today, lang],
  );
  const monthZones = useMemo(() => aggregateHrZones(monthSummary.runs), [monthSummary.runs, lang]);
  const monthBreakdown = useMemo(() => buildRunTypeBreakdown(monthSummary.runs), [monthSummary.runs, lang]);

  // ── Year data ──
  const availableYears = useMemo(() => getAvailableYears(activities, today), [activities, today]);
  const oldestYear = availableYears[0] ?? currentYear;
  const isCurrentYear = selectedYear === currentYear;
  const yearSummary = useMemo(() => summarizeYear(activities, selectedYear), [activities, selectedYear]);
  const yearComparison = useMemo(
    () => compareYearToPrevious(activities, selectedYear, today),
    [activities, selectedYear, today],
  );
  const yearBars = useMemo(
    () => buildYearMonthlyBars(selectedYear, activities, today),
    [selectedYear, activities, today, lang],
  );
  const yearMonthSummaries = useMemo(
    () => getMonthSummaries(activities, new Date(selectedYear, 11, 1), 12),
    [activities, selectedYear, lang],
  );
  const yearZones = useMemo(() => aggregateHrZones(yearSummary.runs), [yearSummary.runs, lang]);
  const yearBreakdown = useMemo(() => buildRunTypeBreakdown(yearSummary.runs), [yearSummary.runs, lang]);

  // ── Navigation handlers ──
  const switchView = (next: PeriodView) => {
    if (next === view) return;
    if (next === 'week') setSearchParams({});
    else setSearchParams({ view: next });
  };

  const setWeek = (date: Date) => {
    const start = getWeekStart(date);
    if (isSameDay(start, currentWeekStart)) {
      setSearchParams({});
    } else {
      setSearchParams({ week: toISODate(start) });
    }
  };

  const goPreviousWeek = () => setWeek(addWeeks(selectedWeekStart, -1));
  const goNextWeek = () => setWeek(addDays(selectedWeekStart, 7));
  const goCurrentWeek = () => setSearchParams({});

  const setMonth = (date: Date) => {
    const start = startOfMonth(date);
    if (isSameMonth(start, currentMonthStart)) {
      setSearchParams({ view: 'month' });
    } else {
      setSearchParams({ view: 'month', month: toISODate(start).slice(0, 7) });
    }
  };
  const goPreviousMonth = () => setMonth(addMonths(selectedMonthStart, -1));
  const goNextMonth = () => setMonth(addMonths(selectedMonthStart, 1));
  const goCurrentMonth = () => setSearchParams({ view: 'month' });

  const setYear = (year: number) => {
    if (year === currentYear) {
      setSearchParams({ view: 'year' });
    } else {
      setSearchParams({ view: 'year', year: String(year) });
    }
  };
  const goPreviousYear = () => setYear(selectedYear - 1);
  const goNextYear = () => setYear(selectedYear + 1);
  const goCurrentYear = () => setSearchParams({ view: 'year' });

  // ── Shared text ──
  const firstName = runnerName.trim().split(/\s+/)[0] || t('Coureur');
  const greeting = greetingFor(today.getHours());

  // ── Week derived values ──
  const remainingKm = Math.max(0, goalKm - week.distanceKm);
  const goalReached = week.runCount > 0 && week.distanceKm >= goalKm;
  const progressPercent = goalKm > 0 ? Math.round((week.distanceKm / goalKm) * 100) : 0;
  const goalMessage =
    week.runCount === 0
      ? t('Aucune sortie enregistrée sur cette semaine. Le prochain footing lancera la dynamique.')
      : goalReached
        ? t('Objectif atteint, belle semaine ! Pensez à récupérer avant la prochaine sortie.')
        : isCurrentWeek
          ? t('Plus que {km} km pour valider votre objectif.', { km: formatKm(remainingKm) })
          : t('Il manquait {km} km pour atteindre l’objectif.', { km: formatKm(remainingKm) });

  const deltaSub = comparison.isPartialComparison
    ? t('vs même jour, sem. dernière')
    : t('vs sem. dernière');
  const distanceDelta = percentDelta(comparison.distancePct, true);
  const durationDelta = percentDelta(comparison.durationPct, true);
  const paceDelta = valueDelta(comparison.paceDeltaSec, ' s', true);
  const hrDelta = valueDelta(comparison.hrDeltaBpm, ' bpm', true);

  const sparkWeeks = trendWeeks.length > 0 ? trendWeeks : allWeeks.slice(-8);
  const distanceSpark = sparkWeeks.map((item) => item.distanceKm);
  const durationSpark = sparkWeeks.map((item) => item.durationSec / 3600);
  const paceSpark = sparkWeeks
    .map((item) => item.paceSec)
    .filter((value): value is number => value != null);
  const hrSpark = sparkWeeks.map((item) => item.avgHr).filter((value): value is number => value != null);

  const latestRuns = useMemo(() => [...week.runs].reverse(), [week.runs]);
  const longest = useMemo(() => longestRun(week.runs), [week.runs]);
  const fastest = useMemo(() => fastestRun(week.runs), [week.runs]);
  const weekMessage = useMemo(() => {
    if (week.runCount === 0) {
      return t('Semaine au repos. Reprenez en douceur avec 20 à 30 minutes de footing facile, sans regarder l’allure.');
    }
    if (goalReached) {
      return t('Objectif validé ! La régularité paie : gardez une séance souple et soignez le sommeil avant de remettre ça.');
    }
    if (longest && longest.distanceKm >= 14) {
      return t('Votre sortie longue est le pilier de la semaine. Hydratez-vous régulièrement et étirez mollets et ischio-jambiers.');
    }
    if (week.runs.some((run) => run.type === 'fractionne')) {
      return t('Belle alternance entre endurance et intensité. Laissez au moins 48 heures entre deux séances exigeantes.');
    }
    return t('Semaine bien équilibrée. Terminez chaque footing par quelques lignes droites pour entretenir la foulée.');
  }, [week, goalReached, longest, lang, t]);

  // ── Active period dataset (month or year) ──
  const period: PeriodDataset | null = useMemo(() => {
    if (view === 'month') {
      const goal = Math.max(1, Math.round(goalKm * 4.33));
      const reached = monthSummary.runCount > 0 && monthSummary.distanceKm >= goal;
      const remaining = Math.max(0, goal - monthSummary.distanceKm);
      const longestMonth = longestRun(monthSummary.runs);
      return {
        mode: 'month',
        runs: monthSummary.runs,
        distanceKm: monthSummary.distanceKm,
        durationSec: monthSummary.durationSec,
        paceSec: monthSummary.paceSec,
        avgHr: monthSummary.avgHr,
        runCount: monthSummary.runCount,
        comparison: monthComparison,
        goal,
        remainingKm: remaining,
        goalReached: reached,
        progressPercent: goal > 0 ? Math.round((monthSummary.distanceKm / goal) * 100) : 0,
        goalMessage: makeGoalMessage('month', monthSummary.runCount, reached, isCurrentMonth, remaining),
        goalEyebrow: t('Objectif du mois'),
        goalUnitNoun: 'mois',
        isCurrent: isCurrentMonth,
        bars: monthBars,
        chartHead: t('Rythme du mois'),
        chartAria: t('Distance parcourue chaque jour de {month}', { month: formatMonthYear(selectedMonthStart) }),
        zones: monthZones,
        zonesSubtitle: t('Temps passé par zone · {period}', { period: formatMonthYear(selectedMonthStart) }),
        breakdown: monthBreakdown,
        breakdownSubtitle: t('Distance par type de séance · {period}', {
          period: formatMonthYear(selectedMonthStart),
        }),
        sparkDistance: monthBars.map((bar) => bar.km),
        sparkDuration: monthBars.map((bar) => bar.durationSec / 3600),
        sparkPace: monthSummary.runs.map((run) => run.paceSec),
        sparkHr: monthSummary.runs.map((run) => run.avgHr),
        runsTitle: t('Les sorties du mois'),
        runsEmpty: t('Aucune sortie enregistrée sur ce mois.'),
        allRunsLabel: t('Toutes les sorties'),
        insightMessage: buildPeriodInsight('month', monthSummary.runs, longestMonth, reached),
        deltaSub: monthComparison.isPartialComparison
          ? t('vs même jour, mois précédent')
          : t('vs mois précédent'),
        footnoteRange: formatMonthYear(selectedMonthStart),
      };
    }
    if (view === 'year') {
      const goal = goalKm * 52;
      const reached = yearSummary.runCount > 0 && yearSummary.distanceKm >= goal;
      const remaining = Math.max(0, goal - yearSummary.distanceKm);
      const longestYear = longestRun(yearSummary.runs);
      return {
        mode: 'year',
        runs: yearSummary.runs,
        distanceKm: yearSummary.distanceKm,
        durationSec: yearSummary.durationSec,
        paceSec: yearSummary.paceSec,
        avgHr: yearSummary.avgHr,
        runCount: yearSummary.runCount,
        comparison: yearComparison,
        goal,
        remainingKm: remaining,
        goalReached: reached,
        progressPercent: goal > 0 ? Math.round((yearSummary.distanceKm / goal) * 100) : 0,
        goalMessage: makeGoalMessage('year', yearSummary.runCount, reached, isCurrentYear, remaining),
        goalEyebrow: t('Objectif de l’année'),
        goalUnitNoun: 'année',
        isCurrent: isCurrentYear,
        bars: yearBars,
        chartHead: t('Rythme de l’année'),
        chartAria: t('Distance parcourue chaque mois de {year}', { year: selectedYear }),
        zones: yearZones,
        zonesSubtitle: t('Temps passé par zone · {period}', { period: selectedYear }),
        breakdown: yearBreakdown,
        breakdownSubtitle: t('Distance par type de séance · {period}', { period: selectedYear }),
        sparkDistance: yearBars.map((bar) => bar.km),
        sparkDuration: yearBars.map((bar) => bar.durationSec / 3600),
        sparkPace: yearMonthSummaries
          .map((item) => item.paceSec)
          .filter((value): value is number => value != null),
        sparkHr: yearMonthSummaries
          .map((item) => item.avgHr)
          .filter((value): value is number => value != null),
        runsTitle: t('Les sorties de l’année'),
        runsEmpty: t('Aucune sortie enregistrée sur cette année.'),
        allRunsLabel: t('Toutes les sorties'),
        insightMessage: buildPeriodInsight('year', yearSummary.runs, longestYear, reached),
        deltaSub: yearComparison.isPartialComparison
          ? t('vs même date, année précédente')
          : t('vs année précédente'),
        footnoteRange: String(selectedYear),
      };
    }
    return null;
  }, [
    view,
    goalKm,
    monthSummary,
    monthComparison,
    monthBars,
    monthZones,
    monthBreakdown,
    isCurrentMonth,
    selectedMonthStart,
    yearSummary,
    yearComparison,
    yearBars,
    yearMonthSummaries,
    yearZones,
    yearBreakdown,
    isCurrentYear,
    selectedYear,
    lang,
    t,
  ]);

  const periodFastest = useMemo(() => (period ? fastestRun(period.runs) : null), [period]);
  const pDistanceDelta = period ? percentDelta(period.comparison.distancePct, true) : null;
  const periodLatestRuns = useMemo(
    () => (period ? [...period.runs].reverse().slice(0, 5) : []),
    [period],
  );
  const periodLongest = useMemo(() => (period ? longestRun(period.runs) : null), [period]);

  const pDurationDelta = period ? percentDelta(period.comparison.durationPct, true) : null;
  const pPaceDelta = period ? valueDelta(period.comparison.paceDeltaSec, ' s', true) : null;
  const pHrDelta = period ? valueDelta(period.comparison.hrDeltaBpm, ' bpm', true) : null;

  const showNextPlan = source === 'demo' && (isWeekView ? isCurrentWeek : Boolean(period?.isCurrent));
  const nextPlan: PlanSession | undefined = showNextPlan ? demoPlan[0] : undefined;
  const nextPlanDate = nextPlan ? parseDate(nextPlan.date) : null;

  const pageTitle = isWeekView ? (
    <>
      {t('Votre semaine,')} <span className="text-gradient">{t('en mouvement.')}</span>
    </>
  ) : period?.mode === 'month' ? (
    <>
      {t('Votre mois,')} <span className="text-gradient">{t('en perspective.')}</span>
    </>
  ) : (
    <>
      {t('Votre année,')} <span className="text-gradient">{t('en chiffres.')}</span>
    </>
  );

  const pageSubtitle = isWeekView
    ? isCurrentWeek
      ? t('Kilomètres, allure, cardio : tout ce qui fait avancer votre semaine de running.')
      : t('Retour sur la semaine du {range} : chiffres, charge et sensations.', {
          range: formatWeekRange(selectedWeekStart),
        })
    : period?.mode === 'month'
      ? isCurrentMonth
        ? t('Kilomètres, régularité et intensité : le bilan complet du mois en cours.')
        : t('Retour sur {month} : volume, allure et zones cardiaques.', {
            month: formatMonthYear(selectedMonthStart),
          })
      : isCurrentYear
        ? t('Bilan annuel : distance, régularité, intensité et records personnels.')
        : t('Bilan de l’année {year} : volume, allure, zones et temps forts.', { year: selectedYear });

  const syncFootnote =
    source === 'garmin'
      ? t(
          apiStatus?.authMode === 'personal'
            ? 'Données synchronisées depuis Garmin Connect.'
            : 'Données synchronisées depuis Garmin Health API.',
        )
      : modeReason === 'demo-auth-error'
        ? t('Clé API refusée par Garmin (401) : vérifiez ou régénérez votre clé API personnelle dans Garmin Connect.')
        : t('Données de démonstration générées localement — aucune clé Garmin requise.');

  return (
    <div className="page dashboard-page">
      <header className="page-head dash-head">
        <div className="dash-head__intro">
          <p className="eyebrow eyebrow--accent">
            <span className="pulse-dot" aria-hidden="true" />
            {greeting}, {firstName} · {formatDayShort(today)}
          </p>
          <h1 className="page-title">{pageTitle}</h1>
          <p className="page-subtitle">{pageSubtitle}</p>
        </div>

        <div className="dash-head__controls">
          <div className="segmented period-switch" role="group" aria-label={t('Choisir la période affichée')}>
            {PERIOD_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`segmented__btn ${view === option.value ? 'is-active' : ''}`}
                aria-pressed={view === option.value}
                onClick={() => switchView(option.value)}
              >
                {t(option.label)}
              </button>
            ))}
          </div>

          {view === 'week' && (
            <div className="week-nav">
              <div className="week-switcher card" role="group" aria-label={t('Naviguer entre les semaines')}>
                <button
                  type="button"
                  className="icon-btn week-switcher__arrow"
                  onClick={goPreviousWeek}
                  disabled={isBeforeOldest}
                  aria-label={t('Semaine précédente')}
                >
                  <ArrowRight size={18} className="icon-flip" aria-hidden="true" />
                </button>
                <div className="week-switcher__center">
                  <span className="week-switcher__eyebrow">
                    {t('Semaine {number}', { number: week.weekNumber })}
                    {isCurrentWeek && <em className="tag tag--lime">{t('En cours')}</em>}
                  </span>
                  <strong>{formatWeekRange(selectedWeekStart)}</strong>
                </div>
                <button
                  type="button"
                  className="icon-btn week-switcher__arrow"
                  onClick={goNextWeek}
                  disabled={isCurrentWeek}
                  aria-label={t('Semaine suivante')}
                >
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </div>
              {!isCurrentWeek && (
                <button type="button" className="btn btn--ghost btn--sm week-nav__today" onClick={goCurrentWeek}>
                  {t('Revenir à cette semaine')}
                </button>
              )}
            </div>
          )}

          {view === 'month' && (
            <div className="week-nav">
              <div className="week-switcher card" role="group" aria-label={t('Naviguer entre les mois')}>
                <button
                  type="button"
                  className="icon-btn week-switcher__arrow"
                  onClick={goPreviousMonth}
                  disabled={selectedMonthStart.getTime() <= oldestMonthStart.getTime()}
                  aria-label={t('Mois précédent')}
                >
                  <ArrowRight size={18} className="icon-flip" aria-hidden="true" />
                </button>
                <div className="week-switcher__center">
                  <span className="week-switcher__eyebrow">
                    {t('Mois')}
                    {isCurrentMonth && <em className="tag tag--lime">{t('En cours')}</em>}
                  </span>
                  <strong>{formatMonthYear(selectedMonthStart)}</strong>
                </div>
                <button
                  type="button"
                  className="icon-btn week-switcher__arrow"
                  onClick={goNextMonth}
                  disabled={isCurrentMonth || selectedMonthStart.getTime() >= currentMonthStart.getTime()}
                  aria-label={t('Mois suivant')}
                >
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </div>
              {!isCurrentMonth && (
                <button type="button" className="btn btn--ghost btn--sm week-nav__today" onClick={goCurrentMonth}>
                  {t('Revenir à ce mois')}
                </button>
              )}
            </div>
          )}

          {view === 'year' && (
            <div className="week-nav">
              <div className="week-switcher card" role="group" aria-label={t('Naviguer entre les années')}>
                <button
                  type="button"
                  className="icon-btn week-switcher__arrow"
                  onClick={goPreviousYear}
                  disabled={selectedYear <= oldestYear}
                  aria-label={t('Année précédente')}
                >
                  <ArrowRight size={18} className="icon-flip" aria-hidden="true" />
                </button>
                <div className="week-switcher__center">
                  <span className="week-switcher__eyebrow">
                    {t('Année')}
                    {isCurrentYear && <em className="tag tag--lime">{t('En cours')}</em>}
                  </span>
                  <strong>{selectedYear}</strong>
                </div>
                <button
                  type="button"
                  className="icon-btn week-switcher__arrow"
                  onClick={goNextYear}
                  disabled={selectedYear >= currentYear}
                  aria-label={t('Année suivante')}
                >
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </div>
              {!isCurrentYear && (
                <button type="button" className="btn btn--ghost btn--sm week-nav__today" onClick={goCurrentYear}>
                  {t('Revenir à cette année')}
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {!onboardingDismissed && (
        <div className="welcome-banner">
          <span className="welcome-banner__icon" aria-hidden="true">
            <Sparkles size={19} />
          </span>
          <p>
            <strong>{t('Bienvenue dans Stride, {name}.', { name: firstName })}</strong>{' '}
            {t(
              'Cliquez sur une sortie pour découvrir FC, allure et parcours. Le menu de gauche donne accès à la liste, au calendrier, aux records et aux réglages.',
            )}
          </p>
          <button type="button" className="btn btn--soft btn--sm" onClick={openHelp}>
            {t('Revoir le guide')}
          </button>
          <button
            type="button"
            className="icon-btn icon-btn--sm welcome-banner__close"
            onClick={dismissOnboarding}
            aria-label={t('Masquer le message de bienvenue')}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}

      {isWeekView ? (
        <>
          <section className="dash-hero-grid" aria-label={t('Résumé de la semaine')}>
            <article className="hero-week card">
              <div className="hero-week__glow" aria-hidden="true" />
              <div className="hero-week__top">
                <div>
                  <p className="eyebrow">{t('Distance parcourue')}</p>
                  <div className="hero-week__value">
                    <span className="hero-week__number">{formatKm(week.distanceKm)}</span>
                    <span className="hero-week__unit">km</span>
                    <span className="hero-week__goal">/ {goalKm} km</span>
                  </div>
                  <div className="hero-week__meta">
                    <span>
                      <RouteIcon size={15} aria-hidden="true" />
                      {t('{count} sortie|{count} sorties', { count: week.runCount })}
                    </span>
                    <span>
                      <Timer size={15} aria-hidden="true" />
                      {formatDurationCompact(week.durationSec)}
                    </span>
                    <span title={deltaSub}>
                      <DeltaChip view={distanceDelta} />
                      <em>{comparison.isPartialComparison ? t('vs même jour') : t('vs sem. dernière')}</em>
                    </span>
                  </div>
                </div>

                <div className="hero-week__progress">
                  <div className="hero-week__progress-head">
                    <span>{t('Progression de l’objectif')}</span>
                    <strong>{t('{percent} %', { percent: progressPercent })}</strong>
                  </div>
                  <div
                    className="progress-bar"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.min(100, progressPercent)}
                    aria-label={t('Progression vers l’objectif hebdomadaire')}
                  >
                    <span
                      className={`progress-bar__fill ${goalReached ? 'is-complete' : ''}`}
                      style={{
                        width: `${Math.min(100, Math.max(progressPercent, week.distanceKm > 0 ? 3 : 0))}%`,
                      }}
                    />
                  </div>
                  <p className="hero-week__progress-note">
                    {goalReached ? (
                      <>
                        <CheckCircle2 size={14} aria-hidden="true" /> {t('Objectif validé')}
                      </>
                    ) : (
                      <>
                        <Target size={14} aria-hidden="true" />
                        {t('{km} km restants', { km: formatKm(remainingKm) })}
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="hero-week__chart">
                <div className="hero-week__chart-head">
                  <span>{t('Rythme de la semaine')}</span>
                  <span className="hero-week__chart-legend">
                    <i className="legend-dot legend-dot--bar" aria-hidden="true" /> {t('Parcouru')}
                    <i className="legend-dot legend-dot--planned" aria-hidden="true" /> {t('Prévu')}
                  </span>
                </div>
                <WeeklyBarsChart data={bars} height={196} />
              </div>
            </article>

            <aside className="goal-card card" aria-label={t('Objectif hebdomadaire')}>
              <header className="card-head">
                <div>
                  <p className="eyebrow">{t('Objectif hebdo')}</p>
                  <h2 className="card-title">{t('Cap sur {km} km', { km: goalKm })}</h2>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={openGoalModal}
                  aria-label={t('Modifier l’objectif hebdomadaire')}
                  title={t('Modifier l’objectif')}
                >
                  <Pencil size={16} aria-hidden="true" />
                </button>
              </header>

              <div className="goal-card__ring">
                <GoalRing value={week.distanceKm} goal={goalKm} size={174} />
              </div>

              <div className="goal-card__summary">
                <div className="goal-card__numbers">
                  <strong>{t('{km} km', { km: formatKm(week.distanceKm) })}</strong>
                  <span>{t('sur {km} km', { km: goalKm })}</span>
                </div>
                <p className="goal-card__message">{goalMessage}</p>

                {nextPlan && nextPlanDate && (
                  <div className="next-session">
                    <RunTypeBadge type={nextPlan.type} iconOnly size="sm" />
                    <div>
                      <span>
                        {t('Prochaine séance · {date} à {time}', {
                          date: formatDayShort(nextPlanDate),
                          time: formatTime(nextPlanDate),
                        })}
                      </span>
                      <strong>
                        {t(nextPlan.title)} · {t('{km} km', { km: formatKm(nextPlan.distanceKm) })}
                      </strong>
                    </div>
                  </div>
                )}
              </div>
            </aside>
          </section>

          <section className="kpi-grid" aria-label={t('Indicateurs clés de la semaine')}>
            <KpiCard
              icon={RouteIcon}
              label={t('Distance')}
              value={formatKm(week.distanceKm)}
              unit="km"
              delta={distanceDelta}
              deltaLabel={deltaSub}
              sparkValues={distanceSpark}
              color="#d4ff3f"
              soft="rgba(212,255,63,0.12)"
            />
            <KpiCard
              icon={Timer}
              label={t('Temps de course')}
              value={formatDurationCompact(week.durationSec)}
              unit=""
              delta={durationDelta}
              deltaLabel={deltaSub}
              sparkValues={durationSpark}
              color="#5aa9ff"
              soft="rgba(90,169,255,0.13)"
            />
            <KpiCard
              icon={Gauge}
              label={t('Allure moyenne')}
              value={formatPace(week.paceSec)}
              unit={week.paceSec != null ? '/km' : ''}
              delta={paceDelta}
              deltaLabel={deltaSub}
              sparkValues={paceSpark}
              color="#3ddbd9"
              soft="rgba(61,219,217,0.12)"
            />
            <KpiCard
              icon={HeartPulse}
              label={t('FC moyenne')}
              value={week.avgHr != null ? String(week.avgHr) : '—'}
              unit={week.avgHr != null ? 'bpm' : ''}
              delta={hrDelta}
              deltaLabel={deltaSub}
              sparkValues={hrSpark}
              color="#ff7a55"
              soft="rgba(255,122,85,0.13)"
            />
          </section>

          <section className="dash-charts-grid" aria-label={t('Analyses de la semaine')}>
            <article className="card chart-card chart-card--trend">
              <header className="card-head">
                <div>
                  <p className="eyebrow">{t('Vue d’ensemble')}</p>
                  <h2 className="card-title">{t('Charge d’entraînement')}</h2>
                  <p className="card-sub">
                    {t('Distance hebdomadaire et FC moyenne · cliquez sur une barre pour ouvrir la semaine')}
                  </p>
                </div>
                <div className="chart-legend" aria-hidden="true">
                  <span>
                    <i className="legend-dot legend-dot--bar" /> {t('Distance (km)')}
                  </span>
                  <span>
                    <i className="legend-dot legend-dot--line" /> {t('FC moyenne (bpm)')}
                  </span>
                </div>
              </header>
              <TrainingTrendChart
                weeks={trendWeeks}
                selectedWeekKey={week.weekKey}
                goalKm={goalKm}
                onSelectWeek={setWeek}
              />
            </article>

            <article className="card chart-card chart-card--zones">
              <header className="card-head">
                <div>
                  <p className="eyebrow">{t('Intensité')}</p>
                  <h2 className="card-title">{t('Zones cardiaques')}</h2>
                  <p className="card-sub">
                    {t('Temps passé par zone · semaine {week}', { week: week.weekNumber })}
                  </p>
                </div>
                <span className="card-head__icon" aria-hidden="true">
                  <HeartPulse size={18} />
                </span>
              </header>
              <HrZonesDonut zones={zoneSlices} />
            </article>
          </section>

          <section className="dash-bottom-grid" aria-label={t('Sorties de la semaine et analyse')}>
            <article className="card latest-card">
              <header className="card-head">
                <div>
                  <p className="eyebrow">{t('À revoir')}</p>
                  <h2 className="card-title">{t('Les sorties de la semaine')}</h2>
                </div>
                <Link to="/activities" className="text-link">
                  {t('Toutes les sorties')} <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </header>

              {latestRuns.length > 0 ? (
                <div className="run-list">
                  {latestRuns.map((run) => (
                    <RunListRow key={run.id} run={run} />
                  ))}
                </div>
              ) : (
                <div className="empty-block">
                  <span className="empty-block__icon" aria-hidden="true">
                    <CalendarDays size={22} />
                  </span>
                  <h3>{t('Aucune sortie cette semaine')}</h3>
                  <p>
                    {t(
                      'Choisissez une autre semaine avec les flèches ci-dessus, ou explorez toutes vos sorties pour retrouver vos parcours.',
                    )}
                  </p>
                  <Link to="/activities" className="btn btn--soft btn--sm">
                    {t('Voir toutes les sorties')}
                  </Link>
                </div>
              )}
            </article>

            <aside className="card insight-card">
              <div className="insight-card__decor" aria-hidden="true">
                <Sparkles size={92} strokeWidth={1} />
              </div>
              <header className="card-head">
                <div>
                  <p className="eyebrow">{t('Le mot du coach')}</p>
                  <h2 className="card-title">{t('Votre lecture de la semaine')}</h2>
                </div>
                <span className="card-head__icon card-head__icon--lime" aria-hidden="true">
                  <Sparkles size={18} />
                </span>
              </header>

              <p className="insight-card__message">{weekMessage}</p>

              {longest && fastest && (
                <>
                  <ul className="insight-list">
                    <li>
                      <span className="insight-list__icon insight-list__icon--violet" aria-hidden="true">
                        <Trophy size={16} />
                      </span>
                      <div>
                        <span>{t('Sortie la plus longue')}</span>
                        <strong>
                          {t(longest.title)} · {t('{km} km', { km: formatKm(longest.distanceKm) })}
                        </strong>
                      </div>
                    </li>
                    <li>
                      <span className="insight-list__icon insight-list__icon--lime" aria-hidden="true">
                        <Gauge size={16} />
                      </span>
                      <div>
                        <span>{t('Meilleure allure moyenne')}</span>
                        <strong>
                          {t(fastest.title)} · {formatPace(fastest.paceSec)} /km
                        </strong>
                      </div>
                    </li>
                    <li>
                      <span className="insight-list__icon insight-list__icon--coral" aria-hidden="true">
                        <CalendarClock size={16} />
                      </span>
                      <div>
                        <span>{t('Dénivelé cumulé')}</span>
                        <strong>{t('{gain} m D+ sur la semaine', { gain: week.elevationGain })}</strong>
                      </div>
                    </li>
                  </ul>
                  <div className="insight-card__actions">
                    <Link
                      to={`/activities/${encodeURIComponent(longest.id)}`}
                      className="btn btn--soft btn--sm insight-card__cta"
                    >
                      {t('Revoir la sortie clé')} <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                    <Link to="/records" className="btn btn--ghost btn--sm insight-card__cta">
                      <Trophy size={15} aria-hidden="true" /> {t('Mes records')}
                    </Link>
                  </div>
                </>
              )}
            </aside>
          </section>

          <p className="dash-footnote">
            <span
              className={`type-dot type-dot--${source === 'garmin' ? 'live' : 'demo'}`}
              aria-hidden="true"
            />
            {syncFootnote}{' '}
            <span className="dash-footnote__sep">·</span>{' '}
            {t('Semaine du {range} · {month}', {
              range: formatWeekRange(selectedWeekStart),
              month: formatMonthYear(today),
            })}
          </p>
        </>
      ) : (
        period && (
          <>
            <section
              className="dash-hero-grid"
              aria-label={t('Résumé de la période : {range}', { range: period.footnoteRange })}
            >
              <article className="hero-week card">
                <div className="hero-week__glow" aria-hidden="true" />
                <div className="hero-week__top">
                  <div>
                    <p className="eyebrow">{t('Distance parcourue')}</p>
                    <div className="hero-week__value">
                      <span className="hero-week__number">{formatKm(period.distanceKm)}</span>
                      <span className="hero-week__unit">km</span>
                      <span className="hero-week__goal">/ {period.goal} km</span>
                    </div>
                    <div className="hero-week__meta">
                      <span>
                        <RouteIcon size={15} aria-hidden="true" />
                        {t('{count} sortie|{count} sorties', { count: period.runCount })}
                      </span>
                      <span>
                        <Timer size={15} aria-hidden="true" />
                        {formatDurationCompact(period.durationSec)}
                      </span>
                      <span title={period.deltaSub}>
                        <DeltaChip view={pDistanceDelta ?? { label: '—', tone: 'neutral', direction: 'flat' }} />
                        <em>
                          {period.mode === 'month'
                            ? period.comparison.isPartialComparison
                              ? t('vs même jour')
                              : t('vs mois précédent')
                            : period.comparison.isPartialComparison
                              ? t('vs même date')
                              : t('vs année précédente')}
                        </em>
                      </span>
                    </div>
                  </div>

                  <div className="hero-week__progress">
                    <div className="hero-week__progress-head">
                      <span>{t('Progression de l’objectif')}</span>
                      <strong>{t('{percent} %', { percent: period.progressPercent })}</strong>
                    </div>
                    <div
                      className="progress-bar"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.min(100, period.progressPercent)}
                      aria-label={
                        period.mode === 'month'
                          ? t('Progression vers l’objectif mensuel')
                          : t('Progression vers l’objectif annuel')
                      }
                    >
                      <span
                        className={`progress-bar__fill ${period.goalReached ? 'is-complete' : ''}`}
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(period.progressPercent, period.distanceKm > 0 ? 3 : 0),
                          )}%`,
                        }}
                      />
                    </div>
                    <p className="hero-week__progress-note">
                      {period.goalReached ? (
                        <>
                          <CheckCircle2 size={14} aria-hidden="true" /> {t('Objectif validé')}
                        </>
                      ) : (
                        <>
                          <Target size={14} aria-hidden="true" />
                          {t('{km} km restants', { km: formatKm(period.remainingKm) })}
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <div className="hero-week__chart">
                  <div className="hero-week__chart-head">
                    <span>{period.chartHead}</span>
                    <span className="hero-week__chart-legend">
                      <i className="legend-dot legend-dot--bar" aria-hidden="true" /> {t('Parcouru')}
                      <i className="legend-dot legend-dot--planned" aria-hidden="true" /> {t('Prévu')}
                    </span>
                  </div>
                  <PeriodBarsChart data={period.bars} height={196} ariaLabel={period.chartAria} />
                </div>
              </article>

              <aside className="goal-card card" aria-label={period.goalEyebrow}>
                <header className="card-head">
                  <div>
                    <p className="eyebrow">{period.goalEyebrow}</p>
                    <h2 className="card-title">{t('Cap sur {km} km', { km: period.goal })}</h2>
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={openGoalModal}
                    aria-label={t('Modifier l’objectif hebdomadaire')}
                    title={t('Objectif calculé à partir de votre objectif hebdomadaire')}
                  >
                    <Pencil size={16} aria-hidden="true" />
                  </button>
                </header>

                <div className="goal-card__ring">
                  <GoalRing value={period.distanceKm} goal={period.goal} size={174} />
                </div>

                <div className="goal-card__summary">
                  <div className="goal-card__numbers">
                    <strong>{t('{km} km', { km: formatKm(period.distanceKm) })}</strong>
                    <span>{t('sur {km} km', { km: period.goal })}</span>
                  </div>
                  <p className="goal-card__message">{period.goalMessage}</p>

                  {nextPlan && nextPlanDate && (
                    <div className="next-session">
                      <RunTypeBadge type={nextPlan.type} iconOnly size="sm" />
                      <div>
                        <span>
                          {t('Prochaine séance · {date} à {time}', {
                            date: formatDayShort(nextPlanDate),
                            time: formatTime(nextPlanDate),
                          })}
                        </span>
                        <strong>
                          {t(nextPlan.title)} · {t('{km} km', { km: formatKm(nextPlan.distanceKm) })}
                        </strong>
                      </div>
                    </div>
                  )}
                </div>
              </aside>
            </section>

            <section className="kpi-grid" aria-label={t('Indicateurs clés de la période')}>
              <KpiCard
                icon={RouteIcon}
                label={t('Distance')}
                value={formatKm(period.distanceKm)}
                unit="km"
                delta={pDistanceDelta ?? { label: '—', tone: 'neutral', direction: 'flat' }}
                deltaLabel={period.deltaSub}
                sparkValues={period.sparkDistance}
                color="#d4ff3f"
                soft="rgba(212,255,63,0.12)"
              />
              <KpiCard
                icon={Timer}
                label={t('Temps de course')}
                value={formatDurationCompact(period.durationSec)}
                unit=""
                delta={pDurationDelta ?? { label: '—', tone: 'neutral', direction: 'flat' }}
                deltaLabel={period.deltaSub}
                sparkValues={period.sparkDuration}
                color="#5aa9ff"
                soft="rgba(90,169,255,0.13)"
              />
              <KpiCard
                icon={Gauge}
                label={t('Allure moyenne')}
                value={formatPace(period.paceSec)}
                unit={period.paceSec != null ? '/km' : ''}
                delta={pPaceDelta ?? { label: '—', tone: 'neutral', direction: 'flat' }}
                deltaLabel={period.deltaSub}
                sparkValues={period.sparkPace}
                color="#3ddbd9"
                soft="rgba(61,219,217,0.12)"
              />
              <KpiCard
                icon={HeartPulse}
                label={t('FC moyenne')}
                value={period.avgHr != null ? String(period.avgHr) : '—'}
                unit={period.avgHr != null ? 'bpm' : ''}
                delta={pHrDelta ?? { label: '—', tone: 'neutral', direction: 'flat' }}
                deltaLabel={period.deltaSub}
                sparkValues={period.sparkHr}
                color="#ff7a55"
                soft="rgba(255,122,85,0.13)"
              />
            </section>

            <section className="dash-charts-grid" aria-label={t('Analyses de la période')}>
              <article className="card chart-card chart-card--trend">
                <header className="card-head">
                  <div>
                    <p className="eyebrow">{t('Répartition')}</p>
                    <h2 className="card-title">{t('Types de séance')}</h2>
                    <p className="card-sub">{period.breakdownSubtitle}</p>
                  </div>
                  <Link to="/activities" className="text-link">
                    {period.allRunsLabel} <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </header>

                {period.breakdown.length > 0 ? (
                  <ul className="type-breakdown">
                    {period.breakdown.map((item) => (
                      <li key={item.type} className="type-breakdown__row">
                        <div className="type-breakdown__head">
                          <RunTypeBadge type={item.type} size="sm" />
                          <span className="type-breakdown__figures">
                            <strong>{t('{km} km', { km: formatKm(item.distanceKm) })}</strong>
                            <em>
                              {t('{count} sortie · {percent} %|{count} sorties · {percent} %', {
                                count: item.count,
                                percent: Math.round(item.percent),
                              })}
                            </em>
                          </span>
                        </div>
                        <div className="type-breakdown__track" aria-hidden="true">
                          <span
                            style={{
                              width: `${Math.max(3, item.percent)}%`,
                              background: RUN_TYPES[item.type].color,
                            }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="empty-block">
                    <span className="empty-block__icon" aria-hidden="true">
                      <CalendarDays size={22} />
                    </span>
                    <h3>{t('Aucune sortie sur la période')}</h3>
                    <p>{period.runsEmpty}</p>
                  </div>
                )}
              </article>

              <article className="card chart-card chart-card--zones">
                <header className="card-head">
                  <div>
                    <p className="eyebrow">{t('Intensité')}</p>
                    <h2 className="card-title">{t('Zones cardiaques')}</h2>
                    <p className="card-sub">{period.zonesSubtitle}</p>
                  </div>
                  <span className="card-head__icon" aria-hidden="true">
                    <HeartPulse size={18} />
                  </span>
                </header>
                <HrZonesDonut zones={period.zones} />
              </article>
            </section>

            <section className="dash-bottom-grid" aria-label={t('Sorties de la période et analyse')}>
              <article className="card latest-card">
                <header className="card-head">
                  <div>
                    <p className="eyebrow">{t('À revoir')}</p>
                    <h2 className="card-title">{period.runsTitle}</h2>
                  </div>
                  <Link to="/activities" className="text-link">
                    {t('Toutes les sorties')} <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </header>

                {periodLatestRuns.length > 0 ? (
                  <>
                    <div className="run-list">
                      {periodLatestRuns.map((run) => (
                        <RunListRow key={run.id} run={run} />
                      ))}
                    </div>
                    {period.runs.length > periodLatestRuns.length && (
                      <p className="latest-card__more">
                        <Link to="/activities" className="text-link">
                          {t('Voir les {count} sorties de la période', { count: period.runs.length })}{' '}
                          <ArrowRight size={15} aria-hidden="true" />
                        </Link>
                      </p>
                    )}
                  </>
                ) : (
                  <div className="empty-block">
                    <span className="empty-block__icon" aria-hidden="true">
                      <CalendarDays size={22} />
                    </span>
                    <h3>{t('Aucune sortie sur la période')}</h3>
                    <p>
                      {period.runsEmpty}{' '}
                      {t('Naviguez vers une autre période ou explorez toutes vos sorties.')}
                    </p>
                    <Link to="/activities" className="btn btn--soft btn--sm">
                      {t('Voir toutes les sorties')}
                    </Link>
                  </div>
                )}
              </article>

              <aside className="card insight-card">
                <div className="insight-card__decor" aria-hidden="true">
                  <Sparkles size={92} strokeWidth={1} />
                </div>
                <header className="card-head">
                  <div>
                    <p className="eyebrow">{t('Le mot du coach')}</p>
                    <h2 className="card-title">
                      {period.mode === 'month'
                        ? t('Votre lecture du mois')
                        : t('Votre lecture de l’année')}
                    </h2>
                  </div>
                  <span className="card-head__icon card-head__icon--lime" aria-hidden="true">
                    <Sparkles size={18} />
                  </span>
                </header>

                <p className="insight-card__message">{period.insightMessage}</p>

                {periodLongest && periodFastest && (
                  <>
                    <ul className="insight-list">
                      <li>
                        <span className="insight-list__icon insight-list__icon--violet" aria-hidden="true">
                          <Trophy size={16} />
                        </span>
                        <div>
                          <span>{t('Sortie la plus longue')}</span>
                          <strong>
                            {t(periodLongest.title)} ·{' '}
                            {t('{km} km', { km: formatKm(periodLongest.distanceKm) })}
                          </strong>
                        </div>
                      </li>
                      <li>
                        <span className="insight-list__icon insight-list__icon--lime" aria-hidden="true">
                          <Gauge size={16} />
                        </span>
                        <div>
                          <span>{t('Meilleure allure moyenne')}</span>
                          <strong>
                            {t(periodFastest.title)} · {formatPace(periodFastest.paceSec)} /km
                          </strong>
                        </div>
                      </li>
                      <li>
                        <span className="insight-list__icon insight-list__icon--coral" aria-hidden="true">
                          <CalendarClock size={16} />
                        </span>
                        <div>
                          <span>{t('Dénivelé cumulé')}</span>
                          <strong>
                            {period.mode === 'month'
                              ? t('{gain} m D+ sur le mois', {
                                  gain: Math.round(
                                    period.runs.reduce((sum, run) => sum + run.elevationGain, 0),
                                  ),
                                })
                              : t('{gain} m D+ sur l’année', {
                                  gain: Math.round(
                                    period.runs.reduce((sum, run) => sum + run.elevationGain, 0),
                                  ),
                                })}
                          </strong>
                        </div>
                      </li>
                    </ul>
                    <div className="insight-card__actions">
                      <Link
                        to={`/activities/${encodeURIComponent(periodLongest.id)}`}
                        className="btn btn--soft btn--sm insight-card__cta"
                      >
                        {t('Revoir la sortie clé')} <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                      <Link to="/records" className="btn btn--ghost btn--sm insight-card__cta">
                        <Trophy size={15} aria-hidden="true" /> {t('Records & classement mondial')}
                      </Link>
                    </div>
                  </>
                )}
              </aside>
            </section>

            <p className="dash-footnote">
              <span
                className={`type-dot type-dot--${source === 'garmin' ? 'live' : 'demo'}`}
                aria-hidden="true"
              />
              {syncFootnote}{' '}
              <span className="dash-footnote__sep">·</span>{' '}
              {period.mode === 'month'
                ? t('Mois de {range}', { range: period.footnoteRange })
                : t('Année {range}', { range: period.footnoteRange })}{' '}
              · {t('{count} sortie|{count} sorties', { count: period.runCount })}
            </p>
          </>
        )
      )}
    </div>
  );
}