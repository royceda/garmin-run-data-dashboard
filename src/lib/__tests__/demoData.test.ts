import { describe, expect, it } from 'vitest';
import {
  DEMO_META,
  DEMO_PROFILE,
  buildCurrentWeekPlan,
  buildDemoActivities,
  buildDemoPlan,
} from '../demoData';
import { getWeekStart, toISODate } from '../dates';
import { RUN_TYPE_ORDER } from '../runMeta';

// Wednesday 13 January 2027, 10:00 local time: two sessions done in the current week.
const REFERENCE = new Date(2027, 0, 13, 10, 0, 0);

describe('buildDemoActivities', () => {
  it('is deterministic for a given reference date', () => {
    const first = buildDemoActivities(REFERENCE);
    const second = buildDemoActivities(REFERENCE);

    expect(second).toEqual(first);
  });

  it('generates 11 complete weeks plus the current week up to today', () => {
    const runs = buildDemoActivities(REFERENCE);

    const endOfToday = new Date(2027, 0, 13, 23, 59, 59).getTime();

    expect(runs).toHaveLength(11 * 4 + 2);
    expect(runs.every((run) => run.source === 'demo')).toBe(true);
    expect(runs.every((run) => new Date(run.date).getTime() <= endOfToday)).toBe(true);
    expect(runs[0].date.slice(0, 10)).toBe('2027-01-13');
  });

  it('produces runs sorted from newest to oldest', () => {
    const runs = buildDemoActivities(REFERENCE);
    const dates = runs.map((run) => run.date);

    expect(dates).toEqual([...dates].sort((a, b) => b.localeCompare(a)));
  });

  it('only generates sessions on Monday, Wednesday, Friday and Sunday', () => {
    const runs = buildDemoActivities(REFERENCE);
    const days = new Set(runs.map((run) => new Date(run.date).getDay()));

    expect([...days].sort()).toEqual([0, 1, 3, 5]);
  });

  it('fills every detail-page dataset with coherent values', () => {
    const runs = buildDemoActivities(REFERENCE);

    for (const run of runs) {
      expect(run.distanceKm).toBeGreaterThan(3);
      expect(run.durationSec).toBeGreaterThan(0);
      expect(run.paceSec).toBeGreaterThan(200);
      expect(run.avgHr).toBeGreaterThan(100);
      expect(run.maxHr).toBeGreaterThanOrEqual(run.avgHr);
      expect(run.streams).toHaveLength(DEMO_META.streamPoints);
      expect(run.route.length).toBeGreaterThanOrEqual(2);
      expect(run.splits.length).toBeGreaterThan(0);
      expect(run.hrZones).toHaveLength(5);
      expect(run.hrZones.reduce((sum, zone) => sum + zone.seconds, 0)).toBeGreaterThan(0);
      expect(run.weather).not.toBeNull();
      expect(run.notes.length).toBeGreaterThan(10);
      expect(run.title.length).toBeGreaterThan(3);
      expect(RUN_TYPE_ORDER).toContain(run.type);
    }
  });

  it('keeps GPS coordinates inside the Paris area bounding box', () => {
    const runs = buildDemoActivities(REFERENCE);

    for (const run of runs) {
      for (const [lat, lng] of run.route) {
        expect(lat).toBeGreaterThan(48.75);
        expect(lat).toBeLessThan(48.95);
        expect(lng).toBeGreaterThan(2.2);
        expect(lng).toBeLessThan(2.5);
      }
    }
  });

  it('starts the first stream point at t = 0 and keeps pace/elevation usable', () => {
    const runs = buildDemoActivities(REFERENCE);

    for (const run of runs) {
      expect(run.streams[0].t).toBe(0);
      for (const point of run.streams) {
        expect(Number.isFinite(point.hr)).toBe(true);
        expect(point.pace).toBeGreaterThan(180);
        expect(Number.isFinite(point.elev)).toBe(true);
        expect(point.cadence).toBeGreaterThan(120);
      }
    }
  });

  it('only includes the Monday session of the current week on a Monday', () => {
    const monday = new Date(2027, 0, 11, 9, 0, 0);
    const runs = buildDemoActivities(monday);

    expect(runs).toHaveLength(11 * 4 + 1);
    expect(runs[0].date.slice(0, 10)).toBe('2027-01-11');
  });

  it('anchors the calendar on the current week whatever the weekday', () => {
    const sunday = new Date(2027, 0, 17, 18, 0, 0);
    const runs = buildDemoActivities(sunday);
    const currentWeekStart = toISODate(getWeekStart(sunday));

    expect(runs).toHaveLength(12 * 4);
    expect(runs[0].date.slice(0, 10)).toBe('2027-01-17');
    expect(runs.some((run) => run.date.slice(0, 10) === currentWeekStart)).toBe(true);
  });
});

describe('buildDemoPlan', () => {
  it('only lists sessions still to come in the current week', () => {
    const plan = buildDemoPlan(REFERENCE);

    // Wednesday 10:00: Friday recovery run and Sunday long run remain.
    expect(plan.map((session) => session.type)).toEqual(['recup', 'long']);
    expect(plan.every((session) => new Date(session.date).getTime() > REFERENCE.getTime())).toBe(true);
    expect(plan.every((session) => session.id.startsWith('plan-'))).toBe(true);
  });

  it('returns an empty plan on Sunday evening', () => {
    const sunday = new Date(2027, 0, 17, 19, 0, 0);

    expect(buildDemoPlan(sunday)).toEqual([]);
  });

  it('builds a full current-week plan with done/planned prefixes', () => {
    const plan = buildCurrentWeekPlan(REFERENCE);

    expect(plan).toHaveLength(4);
    expect(plan.slice(0, 2).every((session) => session.id.startsWith('done-'))).toBe(true);
    expect(plan.slice(2).every((session) => session.id.startsWith('plan-'))).toBe(true);
    expect(plan[3]).toMatchObject({ type: 'long', distanceKm: 16 });
  });
});

describe('demo profile metadata', () => {
  it('exposes the documented baseline profile', () => {
    expect(DEMO_PROFILE).toMatchObject({ name: 'Alex Martin', weeklyGoalKm: 40, hrMax: 190 });
    expect(DEMO_META.weeks).toBe(12);
  });
});
