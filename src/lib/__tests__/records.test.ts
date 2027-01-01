import { describe, expect, it } from 'vitest';
import { buildDemoActivities } from '../demoData';
import {
  RECORD_DISTANCES,
  computePersonalBests,
  estimateWorldPercentile,
  formatTopPercent,
  timeForTopPercent,
  tierForTopPercent,
} from '../records';
import type { Activity, HrZone, Split, StreamPoint } from '../../types';

const REFERENCE = new Date(2027, 0, 13, 10, 0, 0);
const DEMO = buildDemoActivities(REFERENCE);

function makeStream(distanceKm: number, paceSec: number, stepKm = 0.05): StreamPoint[] {
  const points: StreamPoint[] = [];
  const steps = Math.round(distanceKm / stepKm);
  for (let i = 0; i <= steps; i++) {
    const dist = Math.min(distanceKm, i * stepKm);
    points.push({
      t: dist * paceSec,
      dist,
      hr: 150,
      pace: paceSec,
      elev: 20,
      cadence: 170,
      lat: 48.85,
      lng: 2.35,
    });
  }
  return points;
}

function makeSplits(distanceKm: number, paceSec: number): Split[] {
  const full = Math.floor(distanceKm);
  const splits: Split[] = [];
  for (let i = 1; i <= full; i++) {
    splits.push({
      index: i,
      distanceKm: 1,
      durationSec: paceSec,
      paceSec,
      hr: 150,
      elevGain: 5,
      partial: false,
    });
  }
  const rest = Number((distanceKm - full).toFixed(3));
  if (rest > 0.001) {
    splits.push({
      index: full + 1,
      distanceKm: rest,
      durationSec: Math.round(rest * paceSec),
      paceSec,
      hr: 150,
      elevGain: 2,
      partial: true,
    });
  }
  return splits;
}

const HR_ZONES: HrZone[] = [1, 2, 3, 4, 5].map((zone) => ({
  zone: zone as HrZone['zone'],
  label: `Z${zone}`,
  seconds: 600,
}));

function makeActivity(
  id: string,
  distanceKm: number,
  paceSec: number,
  options: { streams?: StreamPoint[]; splits?: Split[] } = {},
): Activity {
  return {
    id,
    title: `Sortie ${id}`,
    type: 'endurance',
    date: '2027-01-10T08:00:00',
    location: 'Paris',
    distanceKm,
    durationSec: Math.round(distanceKm * paceSec),
    paceSec,
    avgHr: 150,
    maxHr: 170,
    elevationGain: 50,
    elevationLoss: 50,
    calories: 500,
    cadence: 170,
    maxCadence: 178,
    strideLengthM: 1.1,
    groundContactMs: 260,
    verticalOscillationCm: 8,
    trainingLoad: 90,
    aerobicTE: 3.2,
    anaerobicTE: 0.4,
    vo2max: 52,
    perceivedEffort: 5,
    weather: null,
    gear: null,
    notes: '',
    routeName: 'Parc',
    route: [],
    streams: options.streams ?? [],
    splits: options.splits ?? [],
    hrZones: HR_ZONES,
    source: 'demo',
  };
}

describe('estimateWorldPercentile', () => {
  it('matches reference anchors', () => {
    expect(estimateWorldPercentile('5k', 1800).topPercent).toBe(60); // 30:00
    expect(estimateWorldPercentile('10k', 3000).topPercent).toBe(25); // 50:00
    expect(estimateWorldPercentile('marathon', 14100).topPercent).toBe(25); // 3:55
  });

  it('is monotonic: a faster time is always a better (smaller) percentile', () => {
    const times = [810, 900, 990, 1140, 1290, 1440, 1620, 1800, 2070, 2400, 2880];
    for (let i = 1; i < times.length; i++) {
      expect(estimateWorldPercentile('5k', times[i]).topPercent).toBeGreaterThan(
        estimateWorldPercentile('5k', times[i - 1]).topPercent,
      );
    }
  });

  it('returns a coherent tier and faster-than percentage', () => {
    const estimate = estimateWorldPercentile('5k', 1800);
    expect(estimate.topPercentLabel).toBe('60 %');
    expect(estimate.fasterThanPercent).toBe(40);
    expect(estimate.tier.label).toBe('Intermédiaire');
    expect(estimate.nextTier?.topPercent).toBe(35);
    expect(estimate.nextTier?.targetTimeSec).toBeLessThan(1800);
    expect(estimate.nextTier?.gainSec).toBeGreaterThan(0);
  });

  it('caps extreme times and ranks sub-elite times inside the elite tier', () => {
    expect(estimateWorldPercentile('5k', 600).topPercent).toBe(0.1);
    expect(estimateWorldPercentile('5k', 600).tier.label).toBe('Élite');
    expect(estimateWorldPercentile('5k', 99999).topPercent).toBeLessThanOrEqual(99.5);
    expect(estimateWorldPercentile('5k', 99999).tier.label).toBe('Débutant');
  });

  it('formats French percentages with one decimal below 10 %', () => {
    expect(formatTopPercent(0.8)).toBe('0,8 %');
    expect(formatTopPercent(5.4)).toBe('5,4 %');
    expect(formatTopPercent(12.6)).toBe('13 %');
  });

  it('resolves tiers at their boundaries', () => {
    expect(tierForTopPercent(1).label).toBe('Élite');
    expect(tierForTopPercent(1.1).label).toBe('Très avancé');
    expect(tierForTopPercent(5).label).toBe('Très avancé');
    expect(tierForTopPercent(5.1).label).toBe('Avancé');
    expect(tierForTopPercent(100).label).toBe('Débutant');
  });

  it('inverts target percentiles back to realistic times', () => {
    const target = timeForTopPercent('10k', 15);
    expect(target).toBeGreaterThan(2400);
    expect(target).toBeLessThan(3000);
    const estimate = estimateWorldPercentile('10k', target);
    expect(estimate.topPercent).toBeCloseTo(15, 0);
  });
});

describe('computePersonalBests', () => {
  it('returns one record per reference distance', () => {
    const bests = computePersonalBests(DEMO);
    expect(bests.map((best) => best.def.id)).toEqual(RECORD_DISTANCES.map((def) => def.id));
  });

  it('unlocks 1 km, 5 km and 10 km on the demo data but not half or marathon', () => {
    const bests = computePersonalBests(DEMO);
    const byId = Object.fromEntries(bests.map((best) => [best.def.id, best]));

    expect(byId['1k'].achieved).toBe(true);
    expect(byId['5k'].achieved).toBe(true);
    expect(byId['10k'].achieved).toBe(true);
    expect(byId.half.achieved).toBe(false);
    expect(byId.marathon.achieved).toBe(false);
    expect(byId.half.world).toBeNull();
    expect(byId.half.longestAvailableKm).toBeGreaterThan(10);
  });

  it('produces plausible times and world rankings on demo data', () => {
    const bests = computePersonalBests(DEMO);
    const byId = Object.fromEntries(bests.map((best) => [best.def.id, best]));

    // 1 km should be faster per km than 10 km (specific speed vs endurance).
    expect(byId['1k'].paceSec!).toBeLessThan(byId['10k'].paceSec!);
    expect(byId['5k'].timeSec!).toBeGreaterThan(700);
    expect(byId['5k'].timeSec!).toBeLessThan(2400);
    expect(byId['10k'].timeSec!).toBeGreaterThan(byId['5k'].timeSec!);
    for (const id of ['1k', '5k', '10k']) {
      const world = byId[id].world;
      expect(world).not.toBeNull();
      expect(world!.topPercent).toBeGreaterThanOrEqual(0.1);
      expect(world!.topPercent).toBeLessThanOrEqual(99.5);
      expect(world!.tier.label.length).toBeGreaterThan(0);
    }
  });

  it('finds the fastest continuous segment inside a longer run via streams', () => {
    // 2 km: first km at 6:00/km, second km at 4:00/km.
    const points: StreamPoint[] = [];
    for (let i = 0; i <= 40; i++) {
      const dist = i * 0.05;
      const t = dist <= 1 ? dist * 360 : 360 + (dist - 1) * 240;
      points.push({ t, dist, hr: 150, pace: dist <= 1 ? 360 : 240, elev: 10, cadence: 170, lat: 0, lng: 0 });
    }
    const run = makeActivity('mixed', 2, 300, { streams: points });
    const [oneK] = computePersonalBests([run]);

    expect(oneK.achieved).toBe(true);
    expect(oneK.timeSec).toBe(240);
    expect(oneK.method).toBe('stream');
    expect(oneK.isSegment).toBe(true);
    expect(oneK.paceSec).toBe(240);
    expect(oneK.activity?.id).toBe('mixed');
  });

  it('falls back to splits when streams are missing', () => {
    const run = makeActivity('split-run', 1, 300, { splits: makeSplits(1, 300) });
    const [oneK] = computePersonalBests([run]);

    expect(oneK.timeSec).toBe(300);
    expect(oneK.method).toBe('splits');
    expect(oneK.isSegment).toBe(false);
  });

  it('falls back to average pace when neither streams nor splits exist', () => {
    const run = makeActivity('avg-run', 5, 310);
    const [oneK, fiveK] = computePersonalBests([run]);

    expect(oneK.timeSec).toBe(310);
    expect(oneK.method).toBe('average');
    expect(fiveK.timeSec).toBe(1550);
    expect(fiveK.method).toBe('average');
  });

  it('keeps the fastest record across multiple activities', () => {
    const slow = makeActivity('slow', 5, 360, { streams: makeStream(5, 360) });
    const fast = makeActivity('fast', 5, 300, { streams: makeStream(5, 300) });
    const [, fiveK] = computePersonalBests([slow, fast]);

    expect(fiveK.activity?.id).toBe('fast');
    expect(fiveK.timeSec).toBe(1500);
  });

  it('returns all locked records for an empty history', () => {
    const bests = computePersonalBests([]);

    expect(bests).toHaveLength(RECORD_DISTANCES.length);
    expect(bests.every((best) => best.achieved === false && best.world === null)).toBe(true);
    expect(bests[0].longestAvailableKm).toBe(0);
  });
});
