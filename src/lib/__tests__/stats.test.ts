import { describe, expect, it } from 'vitest';
import { buildDemoActivities, buildCurrentWeekPlan, buildDemoPlan } from '../demoData';
import { getWeekStart } from '../dates';
import {
  aggregateHrZones,
  buildWeeklyBars,
  compareWeekToPrevious,
  fastestRun,
  getNextPlanSession,
  getRunsForWeek,
  getWeekSummaries,
  groupRunsByMonth,
  longestRun,
  runsInMonth,
  summarizeRuns,
  summarizeWeek,
} from '../stats';

const REFERENCE = new Date(2027, 0, 13, 10, 0, 0);
const ACTIVITIES = buildDemoActivities(REFERENCE);
const CURRENT_WEEK_START = getWeekStart(REFERENCE);

describe('summarizeRuns', () => {
  it('returns neutral totals for an empty list', () => {
    expect(summarizeRuns([])).toEqual({
      distanceKm: 0,
      durationSec: 0,
      paceSec: null,
      avgHr: null,
      elevationGain: 0,
      load: 0,
      runCount: 0,
    });
  });

  it('aggregates distance, time-weighted HR and rounded pace', () => {
    const [a, b] = ACTIVITIES;
    const totals = summarizeRuns([a, b]);

    expect(totals.distanceKm).toBe(Math.round((a.distanceKm + b.distanceKm) * 10) / 10);
    expect(totals.durationSec).toBe(a.durationSec + b.durationSec);
    expect(totals.paceSec).toBe(Math.round((a.durationSec + b.durationSec) / (a.distanceKm + b.distanceKm)));
    expect(totals.runCount).toBe(2);
    expect(totals.avgHr).toBeGreaterThan(100);
  });
});

describe('weekly selection', () => {
  it('filters activities on the Monday-based week window', () => {
    const runs = getRunsForWeek(ACTIVITIES, CURRENT_WEEK_START);

    expect(runs.map((run) => run.date.slice(0, 10))).toEqual(['2027-01-11', '2027-01-13']);
  });

  it('normalises any day passed as week start', () => {
    const wednesday = new Date(2027, 0, 13, 10, 0, 0);
    const runs = getRunsForWeek(ACTIVITIES, wednesday);

    expect(runs).toHaveLength(2);
  });

  it('summarises the selected week', () => {
    const summary = summarizeWeek(ACTIVITIES, CURRENT_WEEK_START);

    expect(summary.weekKey).toBe('2027-01-11');
    expect(summary.runCount).toBe(2);
    expect(summary.runs).toHaveLength(2);
    expect(summary.weekStart.getDay()).toBe(1);
    expect(summary.startLabel.length).toBeGreaterThan(5);
  });

  it('builds ascending 8-week series ending on the current week', () => {
    const summaries = getWeekSummaries(ACTIVITIES, REFERENCE, 8);

    expect(summaries).toHaveLength(8);
    expect(summaries[7].weekKey).toBe('2027-01-11');
    for (let index = 1; index < summaries.length; index += 1) {
      expect(summaries[index].weekStart.getTime()).toBeGreaterThan(summaries[index - 1].weekStart.getTime());
    }
    expect(summaries.slice(0, 7).every((week) => week.runCount === 4)).toBe(true);
  });
});

describe('HR zones', () => {
  it('aggregates all runs into five ordered slices with percentages near 100', () => {
    const slices = aggregateHrZones(ACTIVITIES);
    const totalPercent = slices.reduce((sum, slice) => sum + slice.percent, 0);
    const totalSeconds = slices.reduce((sum, slice) => sum + slice.seconds, 0);

    expect(slices.map((slice) => slice.zone)).toEqual([1, 2, 3, 4, 5]);
    expect(slices.every((slice) => slice.seconds >= 0)).toBe(true);
    expect(totalPercent).toBeGreaterThan(99);
    expect(totalPercent).toBeLessThan(101);
    expect(totalSeconds).toBeGreaterThan(0);
  });

  it('returns zeroed slices for an empty list', () => {
    const slices = aggregateHrZones([]);

    expect(slices).toHaveLength(5);
    expect(slices.every((slice) => slice.seconds === 0 && slice.percent === 0)).toBe(true);
  });
});

describe('buildWeeklyBars', () => {
  it('splits actual and planned distance across the 7 days of the week', () => {
    const plan = buildDemoPlan(REFERENCE);
    const bars = buildWeeklyBars(CURRENT_WEEK_START, ACTIVITIES, plan, REFERENCE);

    expect(bars).toHaveLength(7);
    expect(bars.map((bar) => bar.day)).toEqual(['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']);
    expect(bars[0].km).toBeGreaterThan(0);
    expect(bars[0].plannedKm).toBe(0);
    expect(bars[1].km).toBe(0);
    expect(bars[2].km).toBeGreaterThan(0);
    expect(bars[4].km).toBe(0);
    expect(bars[4].plannedKm).toBeGreaterThan(0);
    expect(bars[4].plannedType).toBe('recup');
    expect(bars[6].plannedKm).toBeGreaterThan(0);
    expect(bars[0].isToday).toBe(false);
    expect(bars[2].isToday).toBe(true);
    expect(bars[3].isFuture).toBe(true);
    expect(bars[1].isFuture).toBe(false);
    expect(bars[0].isFuture).toBe(false);
  });

  it('never reports planned distance on a day that already has a run', () => {
    const activities = buildDemoActivities(new Date(2027, 0, 17, 18, 0, 0));
    const weekStart = getWeekStart(new Date(2027, 0, 17, 18, 0, 0));
    const plan = buildCurrentWeekPlan(new Date(2027, 0, 17, 18, 0, 0));
    const bars = buildWeeklyBars(weekStart, activities, plan, new Date(2027, 0, 17, 18, 0, 0));

    for (const bar of bars) {
      if (bar.km > 0) expect(bar.plannedKm).toBe(0);
    }
  });
});

describe('compareWeekToPrevious', () => {
  it('compares the current week with the same weekdays of last week', () => {
    const comparison = compareWeekToPrevious(ACTIVITIES, CURRENT_WEEK_START, REFERENCE);

    expect(comparison.isPartialComparison).toBe(true);
    expect(comparison.previousRunCount).toBe(2);
    expect(comparison.previousDistanceKm).toBeGreaterThan(0);
    expect(comparison.distancePct).not.toBeNull();
    expect(comparison.paceDeltaSec).not.toBeNull();
    expect(comparison.hrDeltaBpm).not.toBeNull();
  });

  it('compares past full weeks without truncation', () => {
    const lastWeekStart = new Date(CURRENT_WEEK_START);
    lastWeekStart.setDate(lastWeekStart.getDate() - 7);
    const comparison = compareWeekToPrevious(ACTIVITIES, lastWeekStart, REFERENCE);

    expect(comparison.isPartialComparison).toBe(false);
    expect(comparison.previousRunCount).toBe(4);
    expect(comparison.distancePct).not.toBeNull();
  });

  it('returns null deltas when there is no previous activity', () => {
    const empty = compareWeekToPrevious([], CURRENT_WEEK_START, REFERENCE);

    expect(empty.distancePct).toBeNull();
    expect(empty.paceDeltaSec).toBeNull();
    expect(empty.hrDeltaBpm).toBeNull();
    expect(empty.previousRunCount).toBe(0);
  });
});

describe('library helpers', () => {
  it('groups runs by month, newest month first, preserving input order inside groups', () => {
    const groups = groupRunsByMonth(ACTIVITIES);

    expect(groups.length).toBeGreaterThanOrEqual(3);
    expect(groups[0].key).toBe('2027-01');
    expect(groups[0].runs[0].date.slice(0, 10)).toBe('2027-01-13');
    for (let index = 1; index < groups.length; index += 1) {
      expect(groups[index].date.getTime()).toBeLessThan(groups[index - 1].date.getTime());
    }
    expect(groups.reduce((sum, group) => sum + group.runs.length, 0)).toBe(ACTIVITIES.length);
  });

  it('filters runs for a given month', () => {
    const january = new Date(2027, 0, 1);
    const runs = runsInMonth(ACTIVITIES, january);

    expect(runs.length).toBeGreaterThan(0);
    expect(runs.every((run) => run.date.startsWith('2027-01'))).toBe(true);
  });

  it('finds the fastest and longest run', () => {
    expect(fastestRun(ACTIVITIES)?.paceSec).toBe(Math.min(...ACTIVITIES.map((run) => run.paceSec)));
    expect(longestRun(ACTIVITIES)?.distanceKm).toBe(Math.max(...ACTIVITIES.map((run) => run.distanceKm)));
    expect(fastestRun([])).toBeNull();
    expect(longestRun([])).toBeNull();
  });

  it('finds the next planned session strictly after today', () => {
    const plan = buildDemoPlan(REFERENCE);

    expect(getNextPlanSession(plan, REFERENCE)?.type).toBe('recup');
    expect(getNextPlanSession(plan, REFERENCE)?.date.slice(0, 10)).toBe('2027-01-15');
    expect(getNextPlanSession([], REFERENCE)).toBeNull();
  });
});
