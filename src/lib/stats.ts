import {
  addDays,
  addMonths,
  addWeeks,
  getDaysInMonth,
  isSameDay,
  isSameMonth,
  isSameYear,
  startOfMonth,
  startOfYear,
} from 'date-fns';
import type {
  Activity,
  HrZone,
  PlanSession,
  RunType,
  WeekSummary,
} from '../types';
import {
  dayLabels,
  dayLabelsLong,
  dayLetters,
  formatDayShort,
  formatMonthYear,
  formatWeekRange,
  getISOWeek,
  getMondayIndex,
  getWeekStart,
  toISODate,
} from './dates';
import { HR_ZONES, RUN_TYPES } from './runMeta';
import { getLanguage, tr } from '../i18n/core';

export interface HrZoneSlice extends HrZone {
  percent: number;
  color: string;
  short: string;
}

export interface WeeklyBar {
  dayIndex: number;
  day: string;
  dayLong: string;
  letter: string;
  date: Date;
  dateLabel: string;
  /** Actual distance run that day. */
  km: number;
  /** Distance planned but not yet run. */
  plannedKm: number;
  plannedType: RunType | null;
  runCount: number;
  isToday: boolean;
  isFuture: boolean;
}

export interface WeekComparison {
  /** Percentage change vs the comparison period; null when there is nothing to compare. */
  distancePct: number | null;
  durationPct: number | null;
  /** Seconds per km delta (negative = faster). */
  paceDeltaSec: number | null;
  /** BPM delta (negative = lower heart rate). */
  hrDeltaBpm: number | null;
  loadPct: number | null;
  previousDistanceKm: number;
  previousPaceSec: number | null;
  previousAvgHr: number | null;
  previousRunCount: number;
  isPartialComparison: boolean;
}

export interface RunTotals {
  distanceKm: number;
  durationSec: number;
  paceSec: number | null;
  avgHr: number | null;
  elevationGain: number;
  load: number;
  runCount: number;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function summarizeRuns(runs: Activity[]): RunTotals {
  const distance = runs.reduce((sum, run) => sum + run.distanceKm, 0);
  const durationSec = runs.reduce((sum, run) => sum + run.durationSec, 0);
  const hrWeighted = runs.reduce((sum, run) => sum + run.avgHr * run.durationSec, 0);
  const elevationGain = runs.reduce((sum, run) => sum + run.elevationGain, 0);
  const load = runs.reduce((sum, run) => sum + (run.trainingLoad ?? 0), 0);

  return {
    distanceKm: round1(distance),
    durationSec,
    paceSec: distance > 0 ? Math.round(durationSec / distance) : null,
    avgHr: durationSec > 0 ? Math.round(hrWeighted / durationSec) : null,
    elevationGain: Math.round(elevationGain),
    load: Math.round(load),
    runCount: runs.length,
  };
}

export function getRunsForWeek(activities: Activity[], weekStart: Date): Activity[] {
  const start = getWeekStart(weekStart);
  const end = addDays(start, 7);
  const startTime = start.getTime();
  const endTime = end.getTime();
  return activities
    .filter((run) => {
      const time = new Date(run.date).getTime();
      return time >= startTime && time < endTime;
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function summarizeWeek(activities: Activity[], weekStart: Date): WeekSummary {
  const start = getWeekStart(weekStart);
  const runs = getRunsForWeek(activities, start);
  const totals = summarizeRuns(runs);
  return {
    weekStart: start,
    weekKey: toISODate(start),
    weekNumber: getISOWeek(start),
    startLabel: formatWeekRange(start),
    endLabel: formatWeekRange(start),
    runs,
    ...totals,
  };
}

/** Ascending order (oldest → newest), ending with the current week. */
export function getWeekSummaries(
  activities: Activity[],
  reference: Date = new Date(),
  count = 8,
): WeekSummary[] {
  const currentWeekStart = getWeekStart(reference);
  const summaries: WeekSummary[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const start = addWeeks(currentWeekStart, -offset);
    summaries.push(summarizeWeek(activities, start));
  }
  return summaries;
}

export function aggregateHrZones(runs: Activity[]): HrZoneSlice[] {
  const totals = new Map<number, number>();
  for (const run of runs) {
    for (const zone of run.hrZones) {
      totals.set(zone.zone, (totals.get(zone.zone) ?? 0) + zone.seconds);
    }
  }
  const grandTotal = Array.from(totals.values()).reduce((sum, value) => sum + value, 0);
  return HR_ZONES.map((meta) => {
    const seconds = Math.round(totals.get(meta.zone) ?? 0);
    return {
      zone: meta.zone,
      label: tr(meta.label),
      short: meta.short,
      color: meta.color,
      seconds,
      percent: grandTotal > 0 ? (seconds / grandTotal) * 100 : 0,
    };
  });
}

export function buildWeeklyBars(
  weekStart: Date,
  runs: Activity[],
  plan: PlanSession[],
  today: Date = new Date(),
): WeeklyBar[] {
  const start = getWeekStart(weekStart);
  const labels = dayLabels();
  const longLabels = dayLabelsLong();
  const letters = dayLetters();
  return Array.from({ length: 7 }, (_, dayIndex) => {
    const date = addDays(start, dayIndex);
    const dayRuns = runs.filter((run) => isSameDay(new Date(run.date), date));
    const actualKm = round1(dayRuns.reduce((sum, run) => sum + run.distanceKm, 0));
    const planned = plan.find((session) => isSameDay(new Date(session.date), date));
    const isFuture = date.getTime() > new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    return {
      dayIndex,
      day: labels[dayIndex],
      dayLong: longLabels[dayIndex],
      letter: letters[dayIndex],
      date,
      dateLabel: formatDayShort(date),
      km: actualKm,
      plannedKm: actualKm === 0 && planned ? planned.distanceKm : 0,
      plannedType: actualKm === 0 && planned ? planned.type : null,
      runCount: dayRuns.length,
      isToday: isSameDay(date, today),
      isFuture,
    };
  });
}

function percentChange(current: number, previous: number): number | null {
  if (!Number.isFinite(previous) || previous === 0) return null;
  return ((current - previous) / previous) * 100;
}

/**
 * Compares a week with the previous one. For the current week, the previous
 * week is truncated to the same weekday so mid-week comparisons stay fair.
 */
export function compareWeekToPrevious(
  activities: Activity[],
  weekStart: Date,
  today: Date = new Date(),
): WeekComparison {
  const start = getWeekStart(weekStart);
  const currentWeekStart = getWeekStart(today);
  const isCurrentWeek = isSameDay(start, currentWeekStart);
  const currentRuns = getRunsForWeek(activities, start);
  let previousRuns = getRunsForWeek(activities, addWeeks(start, -1));
  let isPartialComparison = false;

  if (isCurrentWeek) {
    const todayIndex = getMondayIndex(today);
    previousRuns = previousRuns.filter((run) => getMondayIndex(new Date(run.date)) <= todayIndex);
    isPartialComparison = true;
  }

  const current = summarizeRuns(currentRuns);
  const previous = summarizeRuns(previousRuns);
  const currentWithComparison = isCurrentWeek
    ? summarizeRuns(
        currentRuns.filter((run) => getMondayIndex(new Date(run.date)) <= getMondayIndex(today)),
      )
    : current;

  return {
    distancePct: percentChange(currentWithComparison.distanceKm, previous.distanceKm),
    durationPct: percentChange(currentWithComparison.durationSec, previous.durationSec),
    paceDeltaSec:
      currentWithComparison.paceSec != null && previous.paceSec != null
        ? currentWithComparison.paceSec - previous.paceSec
        : null,
    hrDeltaBpm:
      currentWithComparison.avgHr != null && previous.avgHr != null
        ? currentWithComparison.avgHr - previous.avgHr
        : null,
    loadPct: percentChange(currentWithComparison.load, previous.load),
    previousDistanceKm: previous.distanceKm,
    previousPaceSec: previous.paceSec,
    previousAvgHr: previous.avgHr,
    previousRunCount: previous.runCount,
    isPartialComparison,
  };
}

/** Distance per week for the mini sparklines, oldest → newest. */
export function getTrendValues(
  activities: Activity[],
  reference: Date,
  count: number,
  selector: (summary: WeekSummary) => number,
): number[] {
  return getWeekSummaries(activities, reference, count)
    .map(selector)
    .filter((value) => Number.isFinite(value));
}

export function getNextPlanSession(plan: PlanSession[], reference: Date = new Date()): PlanSession | null {
  const cutoff = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate()).getTime();
  const upcoming = plan
    .filter((session) => new Date(session.date).getTime() > cutoff)
    .sort((a, b) => a.date.localeCompare(b.date));
  return upcoming[0] ?? null;
}

export function groupRunsByMonth(runs: Activity[]): Array<{ key: string; date: Date; runs: Activity[] }> {
  const groups = new Map<string, { key: string; date: Date; runs: Activity[] }>();
  for (const run of runs) {
    const date = new Date(run.date);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const existing = groups.get(key);
    if (existing) existing.runs.push(run);
    else groups.set(key, { key, date: startOfMonth(date), runs: [run] });
  }
  return Array.from(groups.values()).sort((a, b) => b.date.getTime() - a.date.getTime());
}

export function runsInMonth(runs: Activity[], monthDate: Date): Activity[] {
  return runs.filter((run) => isSameMonth(new Date(run.date), monthDate));
}

export function allTimeTotals(activities: Activity[]): RunTotals {
  return summarizeRuns(activities);
}

/** Duration (in seconds) of a run spent in a given zone, or 0. */
export function zoneSeconds(run: Activity, zone: number): number {
  return run.hrZones.find((item) => item.zone === zone)?.seconds ?? 0;
}

export function fastestRun(runs: Activity[]): Activity | null {
  if (runs.length === 0) return null;
  return runs.reduce((best, run) => (run.paceSec < best.paceSec ? run : best), runs[0]);
}

export function longestRun(runs: Activity[]): Activity | null {
  if (runs.length === 0) return null;
  return runs.reduce((best, run) => (run.distanceKm > best.distanceKm ? run : best), runs[0]);
}

export function runTypeLabel(type: RunType): string {
  return tr(RUN_TYPES[type].label);
}

// ── Month & year summaries ───────────────────────────────────────────────

const MONTH_LABELS_SHORT_BY_LANG = {
  fr: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  es: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
} as const;

const MONTH_LABELS_LONG_BY_LANG = {
  fr: [
    'Janvier',
    'Février',
    'Mars',
    'Avril',
    'Mai',
    'Juin',
    'Juillet',
    'Août',
    'Septembre',
    'Octobre',
    'Novembre',
    'Décembre',
  ],
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
  es: [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
  ],
} as const;

export function monthShortLabel(monthIndex: number): string {
  return MONTH_LABELS_SHORT_BY_LANG[getLanguage()][monthIndex] ?? '';
}

export function monthLongLabel(monthIndex: number): string {
  return MONTH_LABELS_LONG_BY_LANG[getLanguage()][monthIndex] ?? '';
}

export interface PeriodBar {
  key: string;
  label: string;
  tooltipTitle: string;
  tooltipSub: string;
  km: number;
  plannedKm: number;
  plannedType: RunType | null;
  runCount: number;
  durationSec: number;
  isCurrent: boolean;
  isFuture: boolean;
}

export interface MonthSummary extends RunTotals {
  monthStart: Date;
  monthKey: string;
  label: string;
  shortLabel: string;
  daysInMonth: number;
  activeDays: number;
  runs: Activity[];
}

export interface YearSummary extends RunTotals {
  year: number;
  activeMonths: number;
  activeDays: number;
  runs: Activity[];
}

export interface PeriodComparison {
  distancePct: number | null;
  durationPct: number | null;
  paceDeltaSec: number | null;
  hrDeltaBpm: number | null;
  loadPct: number | null;
  previousDistanceKm: number;
  previousRunCount: number;
  isPartialComparison: boolean;
}

export function runsInYear(runs: Activity[], year: number): Activity[] {
  const ref = new Date(year, 0, 1);
  return runs.filter((run) => isSameYear(new Date(run.date), ref));
}

export function countActiveDays(runs: Activity[]): number {
  const days = new Set<string>();
  for (const run of runs) {
    days.add(toISODate(new Date(run.date)));
  }
  return days.size;
}

export function summarizeMonth(activities: Activity[], monthDate: Date): MonthSummary {
  const start = startOfMonth(monthDate);
  const runs = runsInMonth(activities, start).sort((a, b) => a.date.localeCompare(b.date));
  const totals = summarizeRuns(runs);
  const monthKey = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`;
  return {
    ...totals,
    monthStart: start,
    monthKey,
    label: formatMonthYear(start),
    shortLabel: monthShortLabel(start.getMonth()),
    daysInMonth: getDaysInMonth(start),
    activeDays: countActiveDays(runs),
    runs,
  };
}

export function getMonthSummaries(
  activities: Activity[],
  reference: Date,
  count: number,
): MonthSummary[] {
  const refMonth = startOfMonth(reference);
  return Array.from({ length: count }, (_, idx) => {
    const monthStart = addMonths(refMonth, idx - (count - 1));
    return summarizeMonth(activities, monthStart);
  });
}

export function summarizeYear(activities: Activity[], year: number): YearSummary {
  const runs = runsInYear(activities, year).sort((a, b) => a.date.localeCompare(b.date));
  const totals = summarizeRuns(runs);
  const months = new Set<number>();
  for (const run of runs) {
    months.add(new Date(run.date).getMonth());
  }
  return {
    ...totals,
    year,
    activeMonths: months.size,
    activeDays: countActiveDays(runs),
    runs,
  };
}

export function getAvailableYears(activities: Activity[], today: Date = new Date()): number[] {
  const years = new Set<number>([today.getFullYear()]);
  for (const run of activities) {
    years.add(new Date(run.date).getFullYear());
  }
  return Array.from(years).sort((a, b) => a - b);
}

export function buildMonthDailyBars(
  monthDate: Date,
  runs: Activity[],
  plan: PlanSession[],
  today: Date = new Date(),
): PeriodBar[] {
  const start = startOfMonth(monthDate);
  const days = getDaysInMonth(start);
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  return Array.from({ length: days }, (_, index) => {
    const date = addDays(start, index);
    const dayRuns = runs.filter((run) => isSameDay(new Date(run.date), date));
    const actualKm = round1(dayRuns.reduce((sum, run) => sum + run.distanceKm, 0));
    const durationSec = dayRuns.reduce((sum, run) => sum + run.durationSec, 0);
    const planned = plan.find((session) => isSameDay(new Date(session.date), date));
    const dayNum = index + 1;
    return {
      key: toISODate(date),
      label: String(dayNum),
      tooltipTitle: formatDayShort(date),
      tooltipSub: `${dayLabelsLong()[getMondayIndex(date)]}`,
      km: actualKm,
      plannedKm: actualKm === 0 && planned ? planned.distanceKm : 0,
      plannedType: actualKm === 0 && planned ? planned.type : null,
      runCount: dayRuns.length,
      durationSec,
      isCurrent: isSameDay(date, today),
      isFuture: date.getTime() > todayStart,
    };
  });
}

export function buildYearMonthlyBars(
  year: number,
  runs: Activity[],
  today: Date = new Date(),
): PeriodBar[] {
  const currentMonthStart = startOfMonth(today).getTime();
  return Array.from({ length: 12 }, (_, monthIndex) => {
    const monthStart = new Date(year, monthIndex, 1);
    const monthRuns = runs.filter((run) => {
      const d = new Date(run.date);
      return d.getFullYear() === year && d.getMonth() === monthIndex;
    });
    const km = round1(monthRuns.reduce((sum, run) => sum + run.distanceKm, 0));
    const durationSec = monthRuns.reduce((sum, run) => sum + run.durationSec, 0);
    const time = monthStart.getTime();
    return {
      key: `${year}-${String(monthIndex + 1).padStart(2, '0')}`,
      label: monthShortLabel(monthIndex),
      tooltipTitle: `${monthLongLabel(monthIndex)} ${year}`,
      tooltipSub: tr('{count} sortie|{count} sorties', { count: monthRuns.length }),
      km,
      plannedKm: 0,
      plannedType: null,
      runCount: monthRuns.length,
      durationSec,
      isCurrent: time === currentMonthStart,
      isFuture: time > currentMonthStart,
    };
  });
}

export function compareMonthToPrevious(
  activities: Activity[],
  monthDate: Date,
  today: Date = new Date(),
): PeriodComparison {
  const start = startOfMonth(monthDate);
  const prevStart = addMonths(start, -1);
  const isCurrentMonth = isSameMonth(start, today);
  let currentRuns = runsInMonth(activities, start);
  let previousRuns = runsInMonth(activities, prevStart);
  let isPartialComparison = false;

  if (isCurrentMonth) {
    const dayCutoff = today.getDate();
    currentRuns = currentRuns.filter((run) => new Date(run.date).getDate() <= dayCutoff);
    previousRuns = previousRuns.filter((run) => new Date(run.date).getDate() <= dayCutoff);
    isPartialComparison = true;
  }

  const current = summarizeRuns(currentRuns);
  const previous = summarizeRuns(previousRuns);

  return {
    distancePct: percentChange(current.distanceKm, previous.distanceKm),
    durationPct: percentChange(current.durationSec, previous.durationSec),
    paceDeltaSec:
      current.paceSec != null && previous.paceSec != null ? current.paceSec - previous.paceSec : null,
    hrDeltaBpm:
      current.avgHr != null && previous.avgHr != null ? current.avgHr - previous.avgHr : null,
    loadPct: percentChange(current.load, previous.load),
    previousDistanceKm: previous.distanceKm,
    previousRunCount: previous.runCount,
    isPartialComparison,
  };
}

export function compareYearToPrevious(
  activities: Activity[],
  year: number,
  today: Date = new Date(),
): PeriodComparison {
  const isCurrentYear = year === today.getFullYear();
  let currentRuns = runsInYear(activities, year);
  let previousRuns = runsInYear(activities, year - 1);
  let isPartialComparison = false;

  if (isCurrentYear) {
    const cutoffMonth = today.getMonth();
    const cutoffDay = today.getDate();
    const within = (run: Activity) => {
      const d = new Date(run.date);
      return d.getMonth() < cutoffMonth || (d.getMonth() === cutoffMonth && d.getDate() <= cutoffDay);
    };
    currentRuns = currentRuns.filter(within);
    previousRuns = previousRuns.filter(within);
    isPartialComparison = true;
  }

  const current = summarizeRuns(currentRuns);
  const previous = summarizeRuns(previousRuns);

  return {
    distancePct: percentChange(current.distanceKm, previous.distanceKm),
    durationPct: percentChange(current.durationSec, previous.durationSec),
    paceDeltaSec:
      current.paceSec != null && previous.paceSec != null ? current.paceSec - previous.paceSec : null,
    hrDeltaBpm:
      current.avgHr != null && previous.avgHr != null ? current.avgHr - previous.avgHr : null,
    loadPct: percentChange(current.load, previous.load),
    previousDistanceKm: previous.distanceKm,
    previousRunCount: previous.runCount,
    isPartialComparison,
  };
}

export interface RunTypeBreakdownItem {
  type: RunType;
  label: string;
  color: string;
  count: number;
  distanceKm: number;
  percent: number;
}

export function buildRunTypeBreakdown(runs: Activity[]): RunTypeBreakdownItem[] {
  const totalKm = runs.reduce((sum, run) => sum + run.distanceKm, 0);
  const map = new Map<RunType, { count: number; distanceKm: number }>();
  for (const run of runs) {
    const prev = map.get(run.type) ?? { count: 0, distanceKm: 0 };
    map.set(run.type, { count: prev.count + 1, distanceKm: prev.distanceKm + run.distanceKm });
  }
  return Array.from(map.entries())
    .map(([type, data]) => ({
      type,
      label: tr(RUN_TYPES[type].label),
      color: RUN_TYPES[type].color,
      count: data.count,
      distanceKm: round1(data.distanceKm),
      percent: totalKm > 0 ? (data.distanceKm / totalKm) * 100 : 0,
    }))
    .sort((a, b) => b.distanceKm - a.distanceKm);
}

// Keep unused imports from causing warnings if startOfYear isn't referenced elsewhere
export { startOfYear };
