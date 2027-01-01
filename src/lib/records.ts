import type { Activity } from '../types';
import { clamp, formatPercent } from './format';
import { tr } from '../i18n/core';

export type RecordDistanceId = '1k' | '5k' | '10k' | 'half' | 'marathon';

export interface RecordDistanceDef {
  id: RecordDistanceId;
  label: string;
  shortLabel: string;
  distanceKm: number;
  subtitle: string;
}

export const RECORD_DISTANCES: RecordDistanceDef[] = [
  {
    id: '1k',
    label: '1 km',
    shortLabel: '1 km',
    distanceKm: 1,
    subtitle: 'Vitesse pure et capacité anaérobie',
  },
  {
    id: '5k',
    label: '5 km',
    shortLabel: '5 km',
    distanceKm: 5,
    subtitle: 'Référence rapide d’endurance intense',
  },
  {
    id: '10k',
    label: '10 km',
    shortLabel: '10 km',
    distanceKm: 10,
    subtitle: 'Le classique du seuil et de la régularité',
  },
  {
    id: 'half',
    label: 'Semi-marathon',
    shortLabel: '21,1 km',
    distanceKm: 21.0975,
    subtitle: 'Équilibre entre allure soutenue et fond',
  },
  {
    id: 'marathon',
    label: 'Marathon',
    shortLabel: '42,2 km',
    distanceKm: 42.195,
    subtitle: 'L’épreuve reine de l’endurance',
  },
];

interface BenchmarkAnchor {
  /** Time in seconds. */
  timeSec: number;
  /** Top percentage of recreational runners worldwide (e.g. 12 means faster than 88 % of runners). */
  topPercent: number;
}

/**
 * Calibrated reference anchors (all ages & genders combined, recreational running population).
 * Values are interpolated linearly in log-time space for smooth monotonic percentiles.
 */
const WORLD_ANCHORS: Record<RecordDistanceId, BenchmarkAnchor[]> = {
  '1k': [
    { timeSec: 132, topPercent: 0.1 }, // 2:12
    { timeSec: 165, topPercent: 1 }, // 2:45
    { timeSec: 190, topPercent: 5 }, // 3:10
    { timeSec: 215, topPercent: 12 }, // 3:35
    { timeSec: 240, topPercent: 25 }, // 4:00
    { timeSec: 270, topPercent: 42 }, // 4:30
    { timeSec: 300, topPercent: 60 }, // 5:00
    { timeSec: 345, topPercent: 78 }, // 5:45
    { timeSec: 405, topPercent: 92 }, // 6:45
    { timeSec: 480, topPercent: 98 }, // 8:00
  ],
  '5k': [
    { timeSec: 810, topPercent: 0.1 }, // 13:30
    { timeSec: 990, topPercent: 1 }, // 16:30
    { timeSec: 1140, topPercent: 5 }, // 19:00
    { timeSec: 1290, topPercent: 12 }, // 21:30
    { timeSec: 1440, topPercent: 25 }, // 24:00
    { timeSec: 1620, topPercent: 42 }, // 27:00
    { timeSec: 1800, topPercent: 60 }, // 30:00
    { timeSec: 2070, topPercent: 78 }, // 34:30
    { timeSec: 2400, topPercent: 92 }, // 40:00
    { timeSec: 2880, topPercent: 98 }, // 48:00
  ],
  '10k': [
    { timeSec: 1680, topPercent: 0.1 }, // 28:00
    { timeSec: 2070, topPercent: 1 }, // 34:30
    { timeSec: 2400, topPercent: 5 }, // 40:00
    { timeSec: 2670, topPercent: 12 }, // 44:30
    { timeSec: 3000, topPercent: 25 }, // 50:00
    { timeSec: 3360, topPercent: 42 }, // 56:00
    { timeSec: 3720, topPercent: 60 }, // 62:00
    { timeSec: 4320, topPercent: 78 }, // 72:00
    { timeSec: 5040, topPercent: 92 }, // 84:00
    { timeSec: 5880, topPercent: 98 }, // 98:00
  ],
  half: [
    { timeSec: 3600, topPercent: 0.1 }, // 1:00:00
    { timeSec: 4500, topPercent: 1 }, // 1:15:00
    { timeSec: 5220, topPercent: 5 }, // 1:27:00
    { timeSec: 5880, topPercent: 12 }, // 1:38:00
    { timeSec: 6600, topPercent: 25 }, // 1:50:00
    { timeSec: 7320, topPercent: 42 }, // 2:02:00
    { timeSec: 8100, topPercent: 60 }, // 2:15:00
    { timeSec: 9120, topPercent: 78 }, // 2:32:00
    { timeSec: 10500, topPercent: 92 }, // 2:55:00
    { timeSec: 12000, topPercent: 98 }, // 3:20:00
  ],
  marathon: [
    { timeSec: 7680, topPercent: 0.1 }, // 2:08:00
    { timeSec: 9600, topPercent: 1 }, // 2:40:00
    { timeSec: 11100, topPercent: 5 }, // 3:05:00
    { timeSec: 12480, topPercent: 12 }, // 3:28:00
    { timeSec: 14100, topPercent: 25 }, // 3:55:00
    { timeSec: 15600, topPercent: 42 }, // 4:20:00
    { timeSec: 17280, topPercent: 60 }, // 4:48:00
    { timeSec: 19500, topPercent: 78 }, // 5:25:00
    { timeSec: 21900, topPercent: 92 }, // 6:05:00
    { timeSec: 24300, topPercent: 98 }, // 6:45:00
  ],
};

export interface WorldTier {
  label: string;
  color: string;
  description: string;
  maxTopPercent: number;
}

export const WORLD_TIERS: WorldTier[] = [
  { label: 'Élite', color: '#d4ff3f', description: 'Niveau international / national', maxTopPercent: 1 },
  { label: 'Très avancé', color: '#d4ff3f', description: 'Top 5 % des coureurs', maxTopPercent: 5 },
  { label: 'Avancé', color: '#3ddbd9', description: 'Très solide allure régulière', maxTopPercent: 15 },
  { label: 'Confirmé', color: '#5aa9ff', description: 'Au-dessus de la moyenne mondiale', maxTopPercent: 35 },
  { label: 'Intermédiaire', color: '#b592ff', description: 'Dans le cœur du peloton', maxTopPercent: 60 },
  { label: 'Loisir', color: '#ffb84d', description: 'Belle régularité d’endurance', maxTopPercent: 80 },
  { label: 'Débutant', color: '#ff8450', description: 'En pleine progression', maxTopPercent: 100 },
];

export interface WorldRankingEstimate {
  /** Top X % (smaller is faster). e.g. 12.4 means faster than 87.6 % of runners. */
  topPercent: number;
  /** Formatted "12 %" or "0,8 %". */
  topPercentLabel: string;
  /** Percentage of runners you are faster than (100 - topPercent). */
  fasterThanPercent: number;
  tier: WorldTier;
  nextTier: {
    topPercent: number;
    targetTimeSec: number;
    gainSec: number;
  } | null;
}

export function formatTopPercent(topPercent: number): string {
  if (topPercent < 10) return formatPercent(topPercent, 1);
  return formatPercent(Math.round(topPercent), 0);
}

export function tierForTopPercent(topPercent: number): WorldTier {
  const tier = WORLD_TIERS.find((item) => topPercent <= item.maxTopPercent) ?? WORLD_TIERS[WORLD_TIERS.length - 1];
  return { ...tier, label: tr(tier.label), description: tr(tier.description) };
}

function interpolateTopPercent(anchors: BenchmarkAnchor[], timeSec: number): number {
  if (timeSec <= anchors[0].timeSec) return anchors[0].topPercent;
  const last = anchors[anchors.length - 1];
  if (timeSec >= last.timeSec) {
    return clamp(last.topPercent + ((timeSec - last.timeSec) / last.timeSec) * 4, last.topPercent, 99.5);
  }
  const logTime = Math.log(timeSec);
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    if (timeSec >= a.timeSec && timeSec <= b.timeSec) {
      const t = (logTime - Math.log(a.timeSec)) / (Math.log(b.timeSec) - Math.log(a.timeSec));
      return a.topPercent + t * (b.topPercent - a.topPercent);
    }
  }
  return 50;
}

/** Inverse lookup: estimated time (seconds) for a target top percentile. */
export function timeForTopPercent(distanceId: RecordDistanceId, targetTopPercent: number): number {
  const anchors = WORLD_ANCHORS[distanceId];
  if (targetTopPercent <= anchors[0].topPercent) return anchors[0].timeSec;
  const last = anchors[anchors.length - 1];
  if (targetTopPercent >= last.topPercent) return last.timeSec;
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    if (targetTopPercent >= a.topPercent && targetTopPercent <= b.topPercent) {
      const t = (targetTopPercent - a.topPercent) / (b.topPercent - a.topPercent);
      const logTime = Math.log(a.timeSec) + t * (Math.log(b.timeSec) - Math.log(a.timeSec));
      return Math.round(Math.exp(logTime));
    }
  }
  return Math.round(anchors[4].timeSec);
}

const MILESTONE_PERCENTS = [80, 60, 35, 15, 5, 1];

export function estimateWorldPercentile(
  distanceId: RecordDistanceId,
  timeSec: number,
): WorldRankingEstimate {
  const anchors = WORLD_ANCHORS[distanceId];
  const raw = interpolateTopPercent(anchors, Math.max(1, timeSec));
  const topPercent = clamp(Math.round(raw * 10) / 10, 0.1, 99.5);
  const tier = tierForTopPercent(topPercent);

  const nextMilestone = MILESTONE_PERCENTS.find((m) => m < topPercent);
  const nextTier = nextMilestone
    ? (() => {
        const targetTimeSec = timeForTopPercent(distanceId, nextMilestone);
        return {
          topPercent: nextMilestone,
          targetTimeSec,
          gainSec: Math.max(1, Math.round(timeSec - targetTimeSec)),
        };
      })()
    : null;

  return {
    topPercent,
    topPercentLabel: formatTopPercent(topPercent),
    fasterThanPercent: Math.round((100 - topPercent) * 10) / 10,
    tier,
    nextTier,
  };
}

/**
 * Fastest contiguous segment of length `targetKm` found inside an activity's streams.
 * Uses linear interpolation on cumulative distance and elapsed time.
 */
function fastestStreamSegment(activity: Activity, targetKm: number): number | null {
  const pts = activity.streams;
  if (!pts || pts.length < 2) return null;
  const totalDist = pts[pts.length - 1].dist;
  if (totalDist < targetKm) return null;

  let bestSec = Infinity;
  let right = 0;

  for (let left = 0; left < pts.length; left++) {
    const startDist = pts[left].dist;
    const endDist = startDist + targetKm;
    if (endDist > totalDist) break;

    while (right < pts.length - 1 && pts[right].dist < endDist) {
      right++;
    }
    if (right === 0) continue;

    const prev = pts[right - 1];
    const curr = pts[right];
    const span = curr.dist - prev.dist;
    const frac = span > 0 ? clamp((endDist - prev.dist) / span, 0, 1) : 0;
    const endTime = prev.t + frac * (curr.t - prev.t);
    const elapsed = endTime - pts[left].t;

    if (elapsed > 0 && elapsed < bestSec) {
      bestSec = elapsed;
    }
  }

  return Number.isFinite(bestSec) ? Math.round(bestSec) : null;
}

/** Fallback sliding window using per-km splits. */
function fastestSplitSegment(activity: Activity, targetKm: number): number | null {
  const splits = activity.splits;
  if (!splits || splits.length === 0) return null;

  const cumDist: number[] = [0];
  const cumTime: number[] = [0];
  for (const s of splits) {
    cumDist.push(cumDist[cumDist.length - 1] + s.distanceKm);
    cumTime.push(cumTime[cumTime.length - 1] + s.durationSec);
  }
  const totalDist = cumDist[cumDist.length - 1];
  if (totalDist < targetKm) return null;

  let bestSec = Infinity;
  let right = 0;
  for (let left = 0; left < cumDist.length; left++) {
    const endDist = cumDist[left] + targetKm;
    if (endDist > totalDist) break;
    while (right < cumDist.length - 1 && cumDist[right] < endDist) {
      right++;
    }
    const prevD = cumDist[right - 1];
    const currD = cumDist[right];
    const frac = currD > prevD ? clamp((endDist - prevD) / (currD - prevD), 0, 1) : 0;
    const endTime = cumTime[right - 1] + frac * (cumTime[right] - cumTime[right - 1]);
    const elapsed = endTime - cumTime[left];
    if (elapsed > 0 && elapsed < bestSec) {
      bestSec = elapsed;
    }
  }

  return Number.isFinite(bestSec) ? Math.round(bestSec) : null;
}

export interface PersonalBest {
  def: RecordDistanceDef;
  achieved: boolean;
  timeSec: number | null;
  paceSec: number | null;
  activity: Activity | null;
  /** True when the record comes from a faster segment inside a longer run. */
  isSegment: boolean;
  /** Method used to derive the time. */
  method: 'stream' | 'splits' | 'average' | null;
  world: WorldRankingEstimate | null;
  /** Longest run recorded across all activities (for locked progress). */
  longestAvailableKm: number;
}

export function computePersonalBests(activities: Activity[]): PersonalBest[] {
  const longestAvailableKm = activities.reduce((max, run) => Math.max(max, run.distanceKm), 0);

  return RECORD_DISTANCES.map((def) => {
    let bestTime: number | null = null;
    let bestActivity: Activity | null = null;
    let bestMethod: 'stream' | 'splits' | 'average' | null = null;

    for (const run of activities) {
      if (run.distanceKm + 0.02 < def.distanceKm) continue;

      let candidate: number | null = null;
      let method: 'stream' | 'splits' | 'average' = 'average';

      const fromStream = fastestStreamSegment(run, def.distanceKm);
      if (fromStream != null) {
        candidate = fromStream;
        method = 'stream';
      } else {
        const fromSplits = fastestSplitSegment(run, def.distanceKm);
        if (fromSplits != null) {
          candidate = fromSplits;
          method = 'splits';
        } else if (run.paceSec > 0) {
          candidate = Math.round(run.paceSec * def.distanceKm);
          method = 'average';
        }
      }

      if (candidate != null && (bestTime == null || candidate < bestTime)) {
        bestTime = candidate;
        bestActivity = run;
        bestMethod = method;
      }
    }

    if (bestTime == null || bestActivity == null) {
      return {
        def,
        achieved: false,
        timeSec: null,
        paceSec: null,
        activity: null,
        isSegment: false,
        method: null,
        world: null,
        longestAvailableKm,
      };
    }

    const isSegment = bestActivity.distanceKm > def.distanceKm * 1.08;
    const paceSec = bestTime / def.distanceKm;

    return {
      def,
      achieved: true,
      timeSec: bestTime,
      paceSec,
      activity: bestActivity,
      isSegment,
      method: bestMethod,
      world: estimateWorldPercentile(def.id, bestTime),
      longestAvailableKm,
    };
  });
}
