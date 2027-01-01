import { describe, expect, it } from 'vitest';
import { buildCurrentWeekPlan, buildDemoActivities } from '../demoData';
import { getWeekStart } from '../dates';
import {
  buildMonthDailyBars,
  buildRunTypeBreakdown,
  buildYearMonthlyBars,
  compareMonthToPrevious,
  compareYearToPrevious,
  countActiveDays,
  getAvailableYears,
  getMonthSummaries,
  runsInMonth,
  runsInYear,
  summarizeMonth,
  summarizeYear,
} from '../stats';

// Wednesday 13 January 2027, 10:00 local time.
const REFERENCE = new Date(2027, 0, 13, 10, 0, 0);
const ACTIVITIES = buildDemoActivities(REFERENCE);

describe('month summaries', () => {
  it('summarizes a month with totals, active days and runs', () => {
    const january = summarizeMonth(ACTIVITIES, new Date(2027, 0, 1));

    expect(january.monthKey).toBe('2027-01');
    expect(january.daysInMonth).toBe(31);
    expect(january.runs.length).toBe(runsInMonth(ACTIVITIES, new Date(2027, 0, 1)).length);
    expect(january.runCount).toBe(january.runs.length);
    expect(january.distanceKm).toBeGreaterThan(0);
    expect(january.activeDays).toBe(countActiveDays(january.runs));
    expect(january.activeDays).toBeGreaterThan(0);
    expect(january.activeDays).toBeLessThanOrEqual(january.runs.length);
  });

  it('returns an empty month when there are no runs', () => {
    const month = summarizeMonth(ACTIVITIES, new Date(2024, 5, 1));

    expect(month.runCount).toBe(0);
    expect(month.distanceKm).toBe(0);
    expect(month.paceSec).toBeNull();
    expect(month.activeDays).toBe(0);
  });

  it('builds a contiguous list of month summaries ending on the reference month', () => {
    const summaries = getMonthSummaries(ACTIVITIES, REFERENCE, 6);

    expect(summaries).toHaveLength(6);
    expect(summaries[5].monthKey).toBe('2027-01');
    expect(summaries[0].monthKey).toBe('2026-08');
  });

  it('compares the current month fairly by truncating both months to today', () => {
    const comparison = compareMonthToPrevious(ACTIVITIES, new Date(2027, 0, 1), REFERENCE);

    expect(comparison.isPartialComparison).toBe(true);
    // December has runs throughout the month; only days 1–13 count.
    const december = summarizeMonth(ACTIVITIES, new Date(2026, 11, 1));
    const decemberUpTo13 = december.runs.filter((run) => new Date(run.date).getDate() <= 13);
    expect(comparison.previousRunCount).toBe(decemberUpTo13.length);
    expect(comparison.distancePct).not.toBeNull();
  });

  it('compares past months without truncation', () => {
    const comparison = compareMonthToPrevious(ACTIVITIES, new Date(2026, 11, 1), REFERENCE);
    const november = summarizeMonth(ACTIVITIES, new Date(2026, 10, 1));

    expect(comparison.isPartialComparison).toBe(false);
    expect(comparison.previousRunCount).toBe(november.runCount);
  });
});

describe('year summaries', () => {
  it('aggregates all runs of a calendar year', () => {
    const year = summarizeYear(ACTIVITIES, 2026);

    expect(year.runs.length).toBe(runsInYear(ACTIVITIES, 2026).length);
    expect(year.runCount).toBe(year.runs.length);
    expect(year.activeMonths).toBeGreaterThan(0);
    expect(year.activeMonths).toBeLessThanOrEqual(12);
    expect(year.activeDays).toBe(countActiveDays(year.runs));
  });

  it('lists available years in ascending order including the current year', () => {
    const years = getAvailableYears(ACTIVITIES, REFERENCE);

    expect(years).toContain(2026);
    expect(years).toContain(2027);
    expect(years).toEqual([...years].sort((a, b) => a - b));
    expect(new Set(years).size).toBe(years.length);
  });

  it('compares the current year truncated to today vs last year', () => {
    const comparison = compareYearToPrevious(ACTIVITIES, 2027, REFERENCE);

    expect(comparison.isPartialComparison).toBe(true);
    // 2026 has no runs before 13 January, so there is no previous baseline.
    expect(comparison.previousDistanceKm).toBe(0);
    expect(comparison.distancePct).toBeNull();
  });

  it('compares a past year against the previous one', () => {
    const comparison = compareYearToPrevious(ACTIVITIES, 2026, REFERENCE);

    expect(comparison.isPartialComparison).toBe(false);
    expect(comparison.previousDistanceKm).toBe(0);
    const total2026 = summarizeYear(ACTIVITIES, 2026).distanceKm;
    expect(total2026).toBeGreaterThan(300);
  });
});

describe('period bars', () => {
  it('builds one bar per day of the month and marks today', () => {
    const plan = buildCurrentWeekPlan(REFERENCE);
    const bars = buildMonthDailyBars(new Date(2027, 0, 1), ACTIVITIES, plan, REFERENCE);

    expect(bars).toHaveLength(31);
    expect(bars[0].label).toBe('1');
    expect(bars[30].label).toBe('31');
    expect(bars.filter((bar) => bar.isCurrent)).toHaveLength(1);
    expect(bars[12].isCurrent).toBe(true); // 13 January
    expect(bars.some((bar) => bar.km > 0)).toBe(true);
    // Days after today in the current week show planned sessions when provided.
    const planned = bars.filter((bar) => bar.plannedKm > 0);
    expect(planned.length).toBeGreaterThan(0);
    expect(bars.some((bar) => bar.isFuture)).toBe(true);
  });

  it('handles February day counts', () => {
    expect(buildMonthDailyBars(new Date(2027, 1, 1), ACTIVITIES, [], REFERENCE)).toHaveLength(28);
    expect(buildMonthDailyBars(new Date(2028, 1, 1), ACTIVITIES, [], REFERENCE)).toHaveLength(29);
  });

  it('builds twelve monthly bars for a year and flags the current month', () => {
    const bars = buildYearMonthlyBars(2026, ACTIVITIES, REFERENCE);

    expect(bars).toHaveLength(12);
    expect(bars.map((bar) => bar.key).slice(0, 2)).toEqual(['2026-01', '2026-02']);
    expect(bars.every((bar) => bar.isFuture === false)).toBe(true);
    const total = bars.reduce((sum, bar) => sum + bar.km, 0);
    expect(total).toBeCloseTo(summarizeYear(ACTIVITIES, 2026).distanceKm, 0);
  });
});

describe('run type breakdown', () => {
  it('sorts types by distance and reports shares summing to 100 %', () => {
    const runs = ACTIVITIES.filter((run) => runsInMonth([run], new Date(2027, 0, 1)).length > 0);
    const weekRuns = runs.filter((run) => new Date(run.date) >= getWeekStart(REFERENCE));
    const breakdown = buildRunTypeBreakdown(weekRuns.length > 0 ? weekRuns : runs);

    expect(breakdown.length).toBeGreaterThan(0);
    for (let i = 1; i < breakdown.length; i++) {
      expect(breakdown[i - 1].distanceKm).toBeGreaterThanOrEqual(breakdown[i].distanceKm);
    }
    const sum = breakdown.reduce((total, item) => total + item.percent, 0);
    expect(sum).toBeCloseTo(100, 5);
    const count = breakdown.reduce((total, item) => total + item.count, 0);
    expect(count).toBe((weekRuns.length > 0 ? weekRuns : runs).length);
  });

  it('returns an empty breakdown with no runs', () => {
    expect(buildRunTypeBreakdown([])).toEqual([]);
  });
});
