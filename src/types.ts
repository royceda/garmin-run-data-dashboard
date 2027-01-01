export type RunType = 'endurance' | 'fractionne' | 'tempo' | 'recup' | 'long' | 'trail';

export type DataSource = 'demo' | 'garmin';

export type WeatherCondition = 'sunny' | 'partly' | 'cloudy' | 'rain' | 'wind';

export interface Weather {
  tempC: number;
  feelsLikeC: number;
  condition: WeatherCondition;
  label: string;
  windKmh: number;
  humidity: number;
}

/** A single GPS track point: [latitude, longitude]. */
export type LatLng = [number, number];

/** One sampled point of a run. `t` and `dist` are seconds / kilometres from the start. */
export interface StreamPoint {
  t: number;
  dist: number;
  hr: number;
  pace: number;
  elev: number;
  cadence: number;
  lat: number;
  lng: number;
}

export interface Split {
  index: number;
  distanceKm: number;
  durationSec: number;
  paceSec: number;
  hr: number;
  elevGain: number;
  partial: boolean;
}

export interface HrZone {
  zone: 1 | 2 | 3 | 4 | 5;
  label: string;
  seconds: number;
}

export interface Activity {
  id: string;
  title: string;
  type: RunType;
  /** Local ISO date-time, e.g. 2027-01-01T07:30:00 */
  date: string;
  location: string;
  city?: string;
  distanceKm: number;
  durationSec: number;
  /** Average pace in seconds per kilometre. */
  paceSec: number;
  avgHr: number;
  maxHr: number;
  elevationGain: number;
  elevationLoss: number;
  calories: number;
  cadence: number | null;
  maxCadence: number | null;
  strideLengthM: number | null;
  groundContactMs: number | null;
  verticalOscillationCm: number | null;
  trainingLoad: number | null;
  aerobicTE: number | null;
  anaerobicTE: number | null;
  vo2max: number | null;
  perceivedEffort: number | null;
  weather: Weather | null;
  gear: string | null;
  notes: string;
  routeName: string;
  route: LatLng[];
  streams: StreamPoint[];
  splits: Split[];
  hrZones: HrZone[];
  /** Max HR used as the 100 % reference when computing hrZones. */
  hrMaxReference?: number;
  source: DataSource;
  /** Whether detail (streams, route, splits) has been fetched */
  detailStatus?: 'unfetched' | 'fetched';
  /** Whether detail is available to fetch */
  hasDetail?: boolean;
}

export interface PlanSession {
  id: string;
  date: string;
  type: RunType;
  title: string;
  distanceKm: number;
  description: string;
  time: string;
}

export interface WeekSummary {
  weekStart: Date;
  weekKey: string;
  weekNumber: number;
  startLabel: string;
  endLabel: string;
  runs: Activity[];
  distanceKm: number;
  durationSec: number;
  paceSec: number | null;
  avgHr: number | null;
  elevationGain: number;
  load: number;
  runCount: number;
}

export interface ApiStatus {
  configured: boolean;
  source: DataSource | 'unavailable';
  forcedDemo?: boolean;
  authMode?: 'personal' | 'health' | 'none';
  missing?: string[];
  message?: string;
  keyFormatOk?: boolean;
  lastError?: { code: string; status?: number; message?: string; at?: string } | null;
  lastChecked?: string;
}

export interface ToastMessage {
  id: number;
  message: string;
  tone: 'success' | 'info' | 'warning';
}
