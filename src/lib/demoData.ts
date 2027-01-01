import { addDays, differenceInCalendarDays, startOfDay } from 'date-fns';
import type {
  Activity,
  HrZone,
  LatLng,
  PlanSession,
  RunType,
  Split,
  StreamPoint,
  Weather,
  WeatherCondition,
} from '../types';
import { getMondayIndex, getWeekStart, toISODate, toLocalISO } from './dates';
import { clamp, formatPace } from './format';
import { DEFAULT_MAX_HR, RUN_TYPES, emptyHrZones, zoneForHeartRate } from './runMeta';
import { getRouteTheme, makeRoutePoints, pointOnTheme } from './routes';
import { tr } from '../i18n/core';

const STREAM_POINTS = 81;
const ROUTE_POINTS = 121;
const DEMO_WEEKS = 12;

interface WeekConfig {
  distances: [number, number, number, number];
  wed: 'fractionne' | 'tempo';
  sun: 'long' | 'trail';
}

/**
 * The last 11 weeks are complete; index 11 is the current week.
 * Current week: Mon + Wed + Fri are run (if the day has passed), Sunday is planned.
 */
const WEEK_CONFIGS: WeekConfig[] = [
  { distances: [8.0, 9.6, 6.0, 14.0], wed: 'fractionne', sun: 'long' },
  { distances: [8.4, 10.0, 6.2, 15.0], wed: 'tempo', sun: 'long' },
  { distances: [7.8, 9.8, 5.8, 14.2], wed: 'fractionne', sun: 'trail' },
  { distances: [8.8, 11.0, 6.5, 16.0], wed: 'fractionne', sun: 'long' },
  { distances: [8.2, 9.8, 6.0, 14.5], wed: 'tempo', sun: 'long' },
  { distances: [8.6, 10.4, 6.2, 15.5], wed: 'fractionne', sun: 'long' },
  { distances: [9.0, 10.6, 6.8, 16.5], wed: 'tempo', sun: 'trail' },
  { distances: [8.0, 9.4, 5.8, 13.8], wed: 'fractionne', sun: 'long' },
  { distances: [8.8, 10.8, 6.4, 16.0], wed: 'fractionne', sun: 'long' },
  { distances: [9.2, 11.0, 6.6, 16.8], wed: 'tempo', sun: 'trail' },
  { distances: [8.6, 10.4, 6.4, 15.0], wed: 'fractionne', sun: 'long' },
  { distances: [8.4, 10.2, 6.2, 16.0], wed: 'fractionne', sun: 'long' },
];

const SLOT_TIMES: Array<{ hour: number; minute: number }> = [
  { hour: 7, minute: 15 },
  { hour: 18, minute: 30 },
  { hour: 7, minute: 30 },
  { hour: 9, minute: 0 },
];

/** Monday-based day offsets for the four weekly sessions: Mon, Wed, Fri, Sun. */
const SLOT_DAY_OFFSETS = [0, 2, 4, 6];

const THEME_POOLS: Record<RunType, string[]> = {
  recup: ['canal', 'luxembourg', 'buttes', 'montsouris', 'tuileries'],
  fractionne: ['buttes', 'plantes', 'villette', 'montsouris', 'tuileries', 'luxembourg'],
  tempo: ['seine', 'tuileries', 'plantes', 'canal', 'villette', 'berges'],
  endurance: ['vincennes', 'boulogne', 'seine', 'coulee', 'villette', 'plantes', 'berges'],
  long: ['vincennes', 'boulogne', 'seine', 'coulee'],
  trail: ['vincennes', 'boulogne'],
};

const TITLES: Record<RunType, string[]> = {
  endurance: [
    'Endurance matinale',
    'Réveil en douceur',
    'Footing du lundi',
    'Endurance tranquille',
    'Sortie aérobie',
  ],
  fractionne: [
    'Fractionné au parc',
    'Séance VMA 30/30',
    'Répétitions à bloc',
    'Fractionné sur piste',
    'Séance vitesse',
  ],
  tempo: [
    'Tempo sur les quais',
    'Allure seuil',
    'Tempo progressif',
    'Seuil au parc',
    'Sortie tempo',
  ],
  recup: [
    'Récupération active',
    'Footing léger',
    'Décrassage',
    'Récup en douceur',
    'Footing de récupération',
  ],
  long: [
    'Sortie longue du dimanche',
    'Long run matinal',
    'Sortie longue progressive',
    'Endurance fondamentale',
    'Grande boucle',
  ],
  trail: [
    'Trail des reliefs',
    'Sortie nature',
    'Trail vallonné',
    'Exploration forestière',
    'Boucle sauvage',
  ],
};

const NOTES: Record<RunType, string[]> = {
  recup: [
    'Jambes légères après la séance de mercredi. Allure très souple, je me suis fait plaisir.',
    'Séance de récupération sans forcer. La respiration est facile et la foulée relâchée.',
    'Petit footing pour évacuer les courbatures. Objectif : rester dans le vert.',
  ],
  endurance: [
    'Bonne sensation, allure régulière et respiration facile. Le cardio est resté très stable.',
    'Footing matinal sous une lumière parfaite. J’ai laissé les jambes tourner sans regarder la montre.',
    'Séance facile maîtrisée du début à la fin. Un bon socle pour la suite du plan.',
  ],
  fractionne: [
    'Séance exigeante mais les répétitions sont passées à l’allure cible. Fin de séance difficile.',
    'Chaque fraction a été tenue. Le retour au calme a permis de faire redescendre le cardio.',
    'Gros travail de vitesse aujourd’hui. Les sensations étaient bonnes malgré une fin de séance dans le rouge.',
  ],
  tempo: [
    'Allure seuil tenue sur toute la portion tempo. Un peu de marge sur la fin.',
    'Séance tempo propre, avec une belle régularité. Le cardio monte vite mais reste sous contrôle.',
    'Tempo progressif terminé fort. Les jambes répondaient bien dans les derniers kilomètres.',
  ],
  long: [
    'Sortie longue bouclée sans difficulté. Le ravitaillement et la gestion de l’allure étaient bons.',
    'Belle endurance aujourd’hui. Le finish un peu plus rapide montre que la forme est là.',
    'Longue sortie régulière, avec une météo idéale. Les jambes ont bien encaissé la durée.',
  ],
  trail: [
    'Du dénivelé, de beaux sentiers et une vue magnifique. Les montées piquent mais quel plaisir.',
    'Sortie nature très exigeante. La gestion de l’effort dans les côtes était la clé.',
    'Boucle sauvage avec du relief. J’ai marché dans les pentes les plus raides pour préserver le cardio.',
  ],
};

const GEAR = {
  road: ['Nike Pegasus 42', 'Hoka Clifton 10', 'Adidas Adizero SL2', 'Puma Velocity Nitro 4'],
  fast: ['Nike Vaporfly 3', 'Adidas Adizero Boston 13', 'Saucony Endorphin Speed 5'],
  trail: ['Salomon Sense Ride 6', 'Hoka Speedgoat 6', 'Brooks Cascadia 19'],
};

const WEATHER_LABELS: Record<WeatherCondition, string> = {
  sunny: 'Ciel dégagé',
  partly: 'Éclaircies',
  cloudy: 'Couvert',
  rain: 'Pluie fine',
  wind: 'Venteux',
};

const BASE_PACE: Record<RunType, number> = {
  recup: 374,
  endurance: 332,
  long: 333,
  tempo: 284,
  fractionne: 274,
  trail: 388,
};

const TARGET_AVG_HR: Record<RunType, number> = {
  recup: 131,
  endurance: 144,
  long: 148,
  tempo: 159,
  fractionne: 161,
  trail: 151,
};

const CADENCE_BASE: Record<RunType, number> = {
  recup: 167,
  endurance: 174,
  long: 173,
  tempo: 179,
  fractionne: 177,
  trail: 170,
};

const EFFORT_BASE: Record<RunType, number> = {
  recup: 3,
  endurance: 5,
  long: 6,
  tempo: 7,
  fractionne: 8,
  trail: 7,
};

function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function smoothBox(t: number, start: number, end: number, softness: number): number {
  return smoothstep(start, start + softness, t) * (1 - smoothstep(end - softness, end, t));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function sessionTypeForSlot(config: WeekConfig, slotIndex: number): RunType {
  if (slotIndex === 0) return 'endurance';
  if (slotIndex === 1) return config.wed;
  if (slotIndex === 2) return 'recup';
  return config.sun;
}

function sessionDate(weekStart: Date, slotIndex: number): Date {
  const date = addDays(weekStart, slotIndex * 2);
  const { hour, minute } = SLOT_TIMES[slotIndex];
  date.setHours(hour, minute, 0, 0);
  return date;
}

function describeSession(
  weekStart: Date,
  configIndex: number,
  slotIndex: number,
  date: Date,
  type: RunType,
) {
  const isoDate = toISODate(date);
  const seed = hashSeed(`${isoDate}-${type}-${slotIndex}`);
  const pool = THEME_POOLS[type].map(getRouteTheme);
  const theme = pool[(configIndex * 2 + slotIndex * 3 + (seed % pool.length)) % pool.length];
  const titles = TITLES[type];
  const rawTitle = titles[(configIndex + slotIndex * 2 + (seed % titles.length)) % titles.length];
  return { seed, theme, title: tr(rawTitle) };
}

function makeWeather(date: Date, rand: () => number): Weather {
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - start.getTime()) / 86400000);
  const seasonal = 11 + 9 * Math.cos(((dayOfYear - 200) / 365) * Math.PI * 2);
  const hour = date.getHours();
  const tempC = Math.round(seasonal + (rand() - 0.5) * 6 + (hour >= 16 ? 1 : 0));
  const roll = rand();
  const winterBias = date.getMonth() <= 1 || date.getMonth() === 11 ? 0.08 : 0;
  let condition: WeatherCondition;
  if (roll < 0.26) condition = 'sunny';
  else if (roll < 0.62 - winterBias * 0.5) condition = 'partly';
  else if (roll < 0.84) condition = 'cloudy';
  else if (roll < 0.94) condition = 'rain';
  else condition = 'wind';
  const windKmh = Math.round(5 + rand() * 15 + (condition === 'wind' ? 10 : 0));
  const humidity = Math.round(58 + rand() * 26 + (condition === 'rain' ? 8 : 0));
  return {
    tempC,
    feelsLikeC: Math.round(tempC - windKmh * 0.07),
    condition,
    label: tr(WEATHER_LABELS[condition]),
    windKmh,
    humidity: clamp(humidity, 40, 98),
  };
}

interface RunInput {
  weekStart: Date;
  configIndex: number;
  slotIndex: number;
  type: RunType;
  distanceKm: number;
}

function generateRun({ weekStart, configIndex, slotIndex, type, distanceKm }: RunInput): Activity {
  const date = sessionDate(weekStart, slotIndex);
  const { seed, theme, title } = describeSession(weekStart, configIndex, slotIndex, date, type);
  const rand = mulberry32(seed);
  const phase1 = rand() * Math.PI * 2;
  const phase2 = rand() * Math.PI * 2;
  const phase3 = rand() * Math.PI * 2;

  // ── Global metrics ────────────────────────────────────────────────
  const paceJitter =
    type === 'recup' ? 24 : type === 'fractionne' || type === 'tempo' ? 11 : 14;
  const paceSec = Math.round(
    BASE_PACE[type] +
      (rand() - 0.5) * paceJitter +
      (type === 'long' && distanceKm > 15.5 ? 4 : 0) +
      (type === 'recup' && distanceKm > 6.4 ? 6 : 0),
  );
  const durationSec = Math.round(distanceKm * paceSec);

  // ── Pace profile (normalised so the mean factor equals 1) ────────
  const rawFactors: number[] = [];
  const fastIndicator: number[] = [];
  let smoothedFast = 0;

  for (let i = 0; i < STREAM_POINTS; i += 1) {
    const t = i / (STREAM_POINTS - 1);
    let factor: number;
    let fast = 0;

    if (type === 'tempo') {
      const box = smoothBox(t, 0.2, 0.82, 0.035);
      factor = 1.16 - 0.235 * box + 0.015 * Math.sin(2 * Math.PI * 1.3 * t + phase1);
      fast = box;
    } else if (type === 'fractionne') {
      const warm = 0.16;
      const cool = 0.87;
      const cycles = 6;
      let fastCurve = 0;
      if (t > warm && t < cool) {
        const u = ((t - warm) / (cool - warm)) * cycles;
        const frac = u - Math.floor(u);
        fastCurve = smoothBox(frac, 0.08, 0.5, 0.07);
      }
      factor =
        1.17 - 0.35 * fastCurve + 0.012 * Math.sin(2 * Math.PI * 4 * t + phase1) + (t < 0.06 ? 0.02 : 0);
      fast = fastCurve;
    } else if (type === 'trail') {
      factor =
        1 +
        0.085 * Math.sin(2 * Math.PI * 2.2 * t + phase1) +
        0.045 * Math.sin(2 * Math.PI * 5.3 * t + phase2) +
        0.03 * Math.sin(2 * Math.PI * 0.9 * t + phase3);
    } else {
      const drift =
        type === 'long' ? -0.075 * (t - 0.5) : type === 'endurance' ? -0.035 * (t - 0.5) : 0;
      factor =
        1 +
        drift +
        0.036 * Math.sin(2 * Math.PI * 1.15 * t + phase1) +
        0.018 * Math.sin(2 * Math.PI * 3.4 * t + phase2);
      if (type === 'recup') factor = 1 + (factor - 1) * 0.75;
    }

    rawFactors.push(factor);
    smoothedFast = smoothedFast * 0.62 + fast * 0.38;
    fastIndicator.push(smoothedFast);
  }

  const meanFactor = rawFactors.reduce((sum, f) => sum + f, 0) / rawFactors.length;
  const factors = rawFactors.map((f) => f / meanFactor);
  // Smoothed fast indicator is only used for HR/cadence and doesn't need re-normalising.
  const meanFast = fastIndicator.reduce((sum, f) => sum + f, 0) / fastIndicator.length;
  const normalisedFast = fastIndicator.map((f) => (meanFast > 0.02 ? f / meanFast : f));

  // ── Heart rate (target mean per session type) ────────────────────
  const rawHr = factors.map((factor, i) => {
    const t = i / (STREAM_POINTS - 1);
    const wave =
      3.0 * Math.sin(2 * Math.PI * 3.1 * t + phase1) + 1.8 * Math.sin(2 * Math.PI * 7.3 * t + phase2);
    const fast = normalisedFast[i];

    switch (type) {
      case 'recup':
        return 127 + 8 * t + 4.5 * Math.sin(2 * Math.PI * 0.9 * t + phase1) + (factor - 1) * -8 + wave * 0.6;
      case 'endurance':
        return 137 + 12 * t + 4 * Math.sin(2 * Math.PI * 0.8 * t + phase1) + (factor - 1) * -22 + wave * 0.7;
      case 'long':
        return 140 + 12 * t + 4 * Math.sin(2 * Math.PI * 0.75 * t + phase1) + (factor - 1) * -18 + wave * 0.7;
      case 'tempo':
        return 144 + 19 * fast + 5 * t + (factor - 1) * -26 + wave * 0.8;
      case 'fractionne':
        return 136 + 29 * fast + 6 * t + wave * 0.65;
      case 'trail':
      default:
        return (
          143 +
          11 * t +
          8 * Math.sin(2 * Math.PI * 1.7 * t + phase1) +
          (factor - 1) * -22 +
          wave * 0.65
        );
    }
  });
  const rawHrMean = rawHr.reduce((sum, v) => sum + v, 0) / rawHr.length;
  const hrShift = TARGET_AVG_HR[type] + (rand() - 0.5) * 3 - rawHrMean;
  const hrValues = rawHr.map((v) => round1(clamp(v + hrShift, 104, 184)));
  const avgHr = Math.round(hrValues.reduce((sum, v) => sum + v, 0) / hrValues.length);
  const maxHr = Math.min(190, Math.ceil(Math.max(...hrValues)));

  // ── Elevation ─────────────────────────────────────────────────────
  const elevAmplitude =
    type === 'trail'
      ? { a: 42, b: 24, c: 11, slope: 16, base: 62 }
      : type === 'long'
        ? { a: 24, b: 10, c: 4, slope: 10, base: 36 }
        : type === 'tempo' || type === 'fractionne'
          ? { a: 9, b: 4, c: 2, slope: 4, base: 30 }
          : { a: 11, b: 5, c: 2.5, slope: 5, base: 34 };
  const elevValues = Array.from({ length: STREAM_POINTS }, (_, i) => {
    const t = i / (STREAM_POINTS - 1);
    const value =
      elevAmplitude.base +
      elevAmplitude.slope * t +
      elevAmplitude.a * Math.sin(2 * Math.PI * (type === 'trail' ? 2.4 : 1.15) * t + phase1) +
      elevAmplitude.b * Math.sin(2 * Math.PI * (type === 'trail' ? 5.1 : 2.9) * t + phase2) +
      elevAmplitude.c * Math.sin(2 * Math.PI * (type === 'trail' ? 8.6 : 6.2) * t + phase3);
    return round1(Math.max(8, value));
  });

  // ── Cadence & streams ─────────────────────────────────────────────
  const cadenceBase = CADENCE_BASE[type];
  const streams: StreamPoint[] = [];
  let strideSum = 0;
  let cadenceSum = 0;
  let maxCadence = 0;

  for (let i = 0; i < STREAM_POINTS; i += 1) {
    const frac = i / (STREAM_POINTS - 1);
    const pace = paceSec * factors[i];
    const cadenceRaw =
      type === 'fractionne'
        ? 164 + 23 * normalisedFast[i] + 2.2 * Math.sin(2 * Math.PI * 2.2 * frac + phase2)
        : cadenceBase +
          (1 - factors[i]) * 42 +
          2.2 * Math.sin(2 * Math.PI * 2.4 * frac + phase1 + 0.8);
    const cadence = round1(clamp(cadenceRaw, 150, 198));
    const speedMps = 1000 / pace;
    const stride = speedMps / (cadence / 60);
    strideSum += stride;
    cadenceSum += cadence;
    maxCadence = Math.max(maxCadence, cadence);

    const [lat, lng] = pointOnTheme(theme, frac, seed);
    streams.push({
      t: Math.round(frac * durationSec),
      dist: round2(frac * distanceKm),
      hr: hrValues[i],
      pace: round1(pace),
      elev: elevValues[i],
      cadence,
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
    });
  }
  streams[STREAM_POINTS - 1].t = durationSec;
  streams[STREAM_POINTS - 1].dist = distanceKm;

  const avgCadence = Math.round(cadenceSum / STREAM_POINTS);
  const strideLengthM = round2(strideSum / STREAM_POINTS);

  // ── Elevation gain / loss ─────────────────────────────────────────
  let elevationGain = 0;
  let elevationLoss = 0;
  for (let i = 1; i < elevValues.length; i += 1) {
    const delta = elevValues[i] - elevValues[i - 1];
    if (delta > 0) elevationGain += delta;
    else elevationLoss += -delta;
  }
  elevationGain = Math.round(elevationGain);
  elevationLoss = Math.round(elevationLoss);

  // ── Splits (per km + partial last split) ──────────────────────────
  const splits: Split[] = [];
  const fullKm = Math.floor(distanceKm + 1e-9);
  const lastPartial = distanceKm - fullKm;
  const boundaries: Array<{ startKm: number; endKm: number; partial: boolean }> = [];
  for (let km = 1; km <= fullKm; km += 1) {
    boundaries.push({ startKm: km - 1, endKm: km, partial: false });
  }
  if (lastPartial > 0.049) {
    boundaries.push({ startKm: fullKm, endKm: distanceKm, partial: true });
  }

  // Cumulative time along the route, weighted by the local pace profile so each split varies.
  const stepKm = distanceKm / (STREAM_POINTS - 1);
  const cumulativeTime = [0];
  for (let i = 0; i < STREAM_POINTS - 1; i += 1) {
    cumulativeTime.push(cumulativeTime[i] + stepKm * ((streams[i].pace + streams[i + 1].pace) / 2));
  }
  const timeAtFraction = (fraction: number) => {
    const position = clamp(fraction, 0, 1) * (STREAM_POINTS - 1);
    const lower = Math.floor(position);
    const upper = Math.min(STREAM_POINTS - 1, lower + 1);
    return cumulativeTime[lower] + (cumulativeTime[upper] - cumulativeTime[lower]) * (position - lower);
  };
  const timeScale = durationSec / cumulativeTime[STREAM_POINTS - 1];

  boundaries.forEach((boundary, index) => {
    const f1 = boundary.startKm / distanceKm;
    const f2 = boundary.endKm / distanceKm;
    const i1 = Math.round(f1 * (STREAM_POINTS - 1));
    const i2 = Math.min(STREAM_POINTS - 1, Math.max(i1 + 1, Math.round(f2 * (STREAM_POINTS - 1))));
    const segDuration = (timeAtFraction(f2) - timeAtFraction(f1)) * timeScale;
    const segDistance = boundary.endKm - boundary.startKm;
    let hrSum = 0;
    let hrCount = 0;
    let gain = 0;
    for (let i = i1; i <= i2; i += 1) {
      hrSum += streams[i].hr;
      hrCount += 1;
      if (i > i1) {
        const delta = streams[i].elev - streams[i - 1].elev;
        if (delta > 0) gain += delta;
      }
    }
    splits.push({
      index: index + 1,
      distanceKm: round2(segDistance),
      durationSec: Math.round(segDuration),
      paceSec: Math.round(segDuration / segDistance),
      hr: Math.round(hrSum / hrCount),
      elevGain: Math.round(gain),
      partial: boundary.partial,
    });
  });

  // ── Heart rate zones ──────────────────────────────────────────────
  const zones = emptyHrZones();
  for (let i = 0; i < STREAM_POINTS - 1; i += 1) {
    const dt = streams[i + 1].t - streams[i].t;
    const midHr = (streams[i].hr + streams[i + 1].hr) / 2;
    const zone = zoneForHeartRate(midHr, DEFAULT_MAX_HR);
    const target = zones.find((z) => z.zone === zone);
    if (target) target.seconds += dt;
  }
  const roundedZones: HrZone[] = zones.map((zone) => ({
    ...zone,
    seconds: Math.round(zone.seconds),
  }));
  const zoneTotal = roundedZones.reduce((sum, zone) => sum + zone.seconds, 0);
  if (zoneTotal !== durationSec) {
    const largest = roundedZones.reduce((best, zone) => (zone.seconds > best.seconds ? zone : best), roundedZones[0]);
    largest.seconds += durationSec - zoneTotal;
  }

  // ── Derived training metrics ──────────────────────────────────────
  const intensity: Record<RunType, number> = {
    recup: 0.92,
    endurance: 1,
    long: 1.01,
    tempo: 1.05,
    fractionne: 1.06,
    trail: 1.03,
  };
  const calories = Math.round(distanceKm * 66 * intensity[type]);
  const trainingLoad = Math.round(
    (durationSec / 60) * Math.pow(avgHr / 142, 2) * 1.45 * (type === 'trail' ? 1.08 : 1),
  );
  const teBase: Record<RunType, [number, number]> = {
    recup: [2.4, 0.6],
    endurance: [3.2, 0.8],
    long: [3.8, 0.9],
    tempo: [4.1, 1.8],
    fractionne: [4.2, 2.9],
    trail: [3.9, 1.2],
  };
  const jitterTE = () => (rand() - 0.5) * 0.4;
  const aerobicTE = round1(clamp(teBase[type][0] + jitterTE(), 1, 5));
  const anaerobicTE = round1(clamp(teBase[type][1] + jitterTE() * 0.6, 0, 5));
  const groundContactMs = Math.round(250 + (paceSec - 280) * 0.3);
  const verticalOscillationCm = round1(7.8 + (paceSec - 280) * 0.012);
  const perceivedEffort = clamp(
    EFFORT_BASE[type] + Math.round((rand() - 0.5) * 2),
    1,
    10,
  );

  const gearPool = type === 'trail' ? GEAR.trail : type === 'fractionne' || type === 'tempo' ? GEAR.fast : GEAR.road;
  const gear = gearPool[Math.floor(rand() * gearPool.length)];
  const notes = tr(NOTES[type][Math.floor(rand() * NOTES[type].length)]);
  const weather = makeWeather(date, rand);
  const route = makeRoutePoints(theme, seed, ROUTE_POINTS);
  const cycle = configIndex + 1;

  return {
    id: `demo-${toISODate(date)}-${type}`,
    title,
    type,
    date: toLocalISO(date),
    location: theme.name,
    city: theme.city,
    distanceKm,
    durationSec,
    paceSec,
    avgHr,
    maxHr,
    elevationGain,
    elevationLoss,
    calories,
    cadence: avgCadence,
    maxCadence: Math.round(maxCadence),
    strideLengthM,
    groundContactMs,
    verticalOscillationCm,
    trainingLoad,
    aerobicTE,
    anaerobicTE,
    vo2max: 54 + (cycle % 3),
    perceivedEffort,
    weather,
    gear,
    notes,
    routeName: theme.name,
    route,
    streams,
    splits,
    hrZones: roundedZones,
    hrMaxReference: DEFAULT_MAX_HR,
    source: 'demo',
  };
}

/**
 * Generates ~11 complete weeks + the current week up to today.
 * Fully deterministic for a given reference date, so trends and routes stay stable.
 */
export function buildDemoActivities(reference: Date = new Date()): Activity[] {
  const today = startOfDay(reference);
  const currentWeekStart = getWeekStart(reference);
  const runs: Activity[] = [];

  for (let configIndex = 0; configIndex < DEMO_WEEKS; configIndex += 1) {
    const offset = configIndex - (DEMO_WEEKS - 1);
    const weekStart = addDays(currentWeekStart, offset * 7);
    const config = WEEK_CONFIGS[configIndex];

    for (let slotIndex = 0; slotIndex < 4; slotIndex += 1) {
      const date = sessionDate(weekStart, slotIndex);
      if (differenceInCalendarDays(startOfDay(date), today) > 0) continue;
      const type = sessionTypeForSlot(config, slotIndex);
      runs.push(
        generateRun({
          weekStart,
          configIndex,
          slotIndex,
          type,
          distanceKm: config.distances[slotIndex],
        }),
      );
    }
  }

  return runs.sort((a, b) => b.date.localeCompare(a.date));
}

/** Remaining planned sessions of the current demo week. */
export function buildDemoPlan(reference: Date = new Date()): PlanSession[] {
  const today = startOfDay(reference);
  const weekStart = getWeekStart(reference);
  const configIndex = DEMO_WEEKS - 1;
  const config = WEEK_CONFIGS[configIndex];
  const todayIndex = getMondayIndex(reference);
  const plan: PlanSession[] = [];

  for (let slotIndex = 0; slotIndex < 4; slotIndex += 1) {
    if (SLOT_DAY_OFFSETS[slotIndex] <= todayIndex) continue;
    const date = sessionDate(weekStart, slotIndex);
    const type = sessionTypeForSlot(config, slotIndex);
    const distanceKm = config.distances[slotIndex];
    const { title } = describeSession(weekStart, configIndex, slotIndex, date, type);
    const meta = RUN_TYPES[type];
    const paceTarget = formatPace(BASE_PACE[type]);
    plan.push({
      id: `plan-${toISODate(date)}-${type}`,
      date: toLocalISO(date),
      type,
      title,
      distanceKm,
      time: `${String(SLOT_TIMES[slotIndex].hour).padStart(2, '0')}:${String(SLOT_TIMES[slotIndex].minute).padStart(2, '0')}`,
      description: tr('{description} Allure cible : {pace} /km.', { description: tr(meta.description), pace: paceTarget }),
    });
  }

  return plan;
}

/** Current week's full demo plan (used to preview future days in the hero chart). */
export function buildCurrentWeekPlan(reference: Date = new Date()): PlanSession[] {
  const weekStart = getWeekStart(reference);
  const configIndex = DEMO_WEEKS - 1;
  const config = WEEK_CONFIGS[configIndex];
  const todayIndex = getMondayIndex(reference);
  const plan: PlanSession[] = [];

  for (let slotIndex = 0; slotIndex < 4; slotIndex += 1) {
    const date = sessionDate(weekStart, slotIndex);
    const type = sessionTypeForSlot(config, slotIndex);
    const distanceKm = config.distances[slotIndex];
    const { title } = describeSession(weekStart, configIndex, slotIndex, date, type);
    const meta = RUN_TYPES[type];
    const done = SLOT_DAY_OFFSETS[slotIndex] <= todayIndex;
    plan.push({
      id: `${done ? 'done' : 'plan'}-${toISODate(date)}-${type}`,
      date: toLocalISO(date),
      type,
      title,
      distanceKm,
      time: `${String(SLOT_TIMES[slotIndex].hour).padStart(2, '0')}:${String(SLOT_TIMES[slotIndex].minute).padStart(2, '0')}`,
      description: tr('{description} Allure cible : {pace} /km.', { description: tr(meta.description), pace: formatPace(BASE_PACE[type]) }),
    });
  }

  return plan;
}

export const DEMO_PROFILE = {
  name: 'Alex Martin',
  city: 'Paris',
  weeklyGoalKm: 40,
  hrMax: DEFAULT_MAX_HR,
};

/** Used by tests and documentation. */
export const DEMO_META = {
  weeks: DEMO_WEEKS,
  streamPoints: STREAM_POINTS,
  routePoints: ROUTE_POINTS,
};
