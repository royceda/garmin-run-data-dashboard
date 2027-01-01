/**
 * Garmin adapter — two authentication modes:
 *
 * 1. Garmin Connect Personal API (recommended, default when a personal API key is set)
 *    The key is created in Garmin Connect (web) → Settings → Personal API Key.
 *    It is exchanged for a 24 h OAuth2 bearer token:
 *      POST {personalBase}/personalapitoken-service/personal-api/personal-api-key/token
 *      Authorization: ApiKey <key>
 *    The response body is the raw JWT (plain text, or a JSON object with access_token).
 *    Data calls then use `Authorization: Bearer <token>`:
 *      GET {personalBase}/activitylist-service/activities/search/activities?start=…&limit=…&startDate=…&endDate=…
 *      GET {personalBase}/activity-service/activity/{id}/details?maxChartSize=…&maxPolylineSize=…
 *
 * 2. Garmin Health API (OAuth 1.0a, approved Garmin Connect Developer Program partners)
 *      GET {base}/wellness-api/rest/activities?uploadStartTimeInSeconds=…&uploadEndTimeInSeconds=…
 *      GET {base}/wellness-api/rest/activityDetails?uploadStartTimeInSeconds=…&uploadEndTimeInSeconds=…
 *
 * Credentials never leave this server process. Garmin's payloads do not always
 * include running dynamics, weather or gear; missing fields are returned as
 * null so the UI can hide them.
 */

import crypto from 'node:crypto';
import zlib from 'node:zlib';

const HEALTH_REQUIRED_VARS = [
  'GARMIN_CLIENT_ID',
  'GARMIN_CLIENT_SECRET',
  'GARMIN_ACCESS_TOKEN',
  'GARMIN_ACCESS_TOKEN_SECRET',
];

/** Accepted env variable names for the Garmin Connect Personal API key. */
export const PERSONAL_KEY_VARS = ['GARMIN_PERSONAL_API_KEY', 'GARMIN_API_KEY'];

/**
 * Throwable raised when Garmin rejects the Personal API key (401/403).
 * `code` lets the HTTP layer and UI distinguish an auth problem from a
 * transient network/API error.
 */
export class GarminAuthError extends Error {
  constructor(message, status = 401) {
    super(message);
    this.name = 'GarminAuthError';
    this.code = 'garmin_auth_failed';
    this.status = status;
  }
}

/**
 * Garmin Connect personal API keys start with `GCDC_` and contain letters,
 * digits, dots, hyphens and underscores (e.g. `GCDC_<uuid>.<uuid>.<token>.<n>`).
 * Used only for a non-blocking warning: the token endpoint remains the source
 * of truth.
 */
export function looksLikePersonalApiKey(key) {
  return /^GCDC_[A-Za-z0-9._-]{20,}$/.test(String(key ?? '').trim());
}

const DEFAULT_PERSONAL_BASE_URL = 'https://personal.connectapi.garmin.com';
const PERSONAL_TOKEN_PATH = '/personalapitoken-service/personal-api/personal-api-key/token';
const PERSONAL_TOKEN_DEFAULT_TTL_MS = 12 * 60 * 60 * 1000;

const ZONE_META = [
  { zone: 1, label: 'Récupération', color: '#5ac8fa', floor: 0.5 },
  { zone: 2, label: 'Endurance', color: '#3ddbd9', floor: 0.6 },
  { zone: 3, label: 'Aérobie', color: '#d4ff3f', floor: 0.7 },
  { zone: 4, label: 'Seuil', color: '#ffb84d', floor: 0.8 },
  { zone: 5, label: 'VO2 max', color: '#ff6b4a', floor: 0.9 },
];

/** Read configuration from environment variables. */
export function getGarminConfig(env = process.env) {
  const apiKey = String(env.GARMIN_PERSONAL_API_KEY || env.GARMIN_API_KEY || '').trim();
  const personalPresent = apiKey.length > 0;
  const healthMissing = HEALTH_REQUIRED_VARS.filter((key) => !env[key] || !String(env[key]).trim());
  const healthPresent = healthMissing.length === 0;

  // The personal API key wins when both modes are configured.
  const authMode = personalPresent ? 'personal' : healthPresent ? 'health' : 'none';
  const credentialsPresent = personalPresent || healthPresent;
  const forcedDemo = env.GARMIN_DEMO === '1' || String(env.GARMIN_DEMO).toLowerCase() === 'true';
  const rawBase = (env.GARMIN_API_BASE_URL || 'https://apis.garmin.com').trim();
  const baseUrl = rawBase.replace(/\/+$/, '');
  const personalBaseUrl = (env.GARMIN_PERSONAL_API_BASE_URL || DEFAULT_PERSONAL_BASE_URL).trim().replace(/\/+$/, '');
  const parsedDays = Number.parseInt(env.GARMIN_DAYS || '90', 10);
  const days = Number.isFinite(parsedDays) ? Math.min(1095, Math.max(1, parsedDays)) : 90;
  const parsedMaxHr = Number.parseInt(env.GARMIN_MAX_HR || '190', 10);
  const maxHr = Number.isFinite(parsedMaxHr) ? Math.min(230, Math.max(120, parsedMaxHr)) : 190;
  const parsedMaxActivities = Number.parseInt(env.GARMIN_MAX_ACTIVITIES || '80', 10);
  const maxActivities = Number.isFinite(parsedMaxActivities) ? Math.min(1000, Math.max(1, parsedMaxActivities)) : 80;
  const parsedDetailLimit = Number.parseInt(env.GARMIN_DETAIL_LIMIT || '40', 10);
  const detailLimit = Number.isFinite(parsedDetailLimit)
    ? Math.min(maxActivities, Math.max(0, parsedDetailLimit))
    : Math.min(maxActivities, 40);

  return {
    authMode,
    apiKey,
    personalKeyFormatOk: personalPresent ? looksLikePersonalApiKey(apiKey) : null,
    clientId: env.GARMIN_CLIENT_ID?.trim() ?? '',
    clientSecret: env.GARMIN_CLIENT_SECRET?.trim() ?? '',
    accessToken: env.GARMIN_ACCESS_TOKEN?.trim() ?? '',
    accessTokenSecret: env.GARMIN_ACCESS_TOKEN_SECRET?.trim() ?? '',
    baseUrl,
    personalBaseUrl,
    days,
    maxHr,
    maxActivities,
    detailLimit,
    missing: authMode === 'none' ? ['GARMIN_PERSONAL_API_KEY'] : [],
    credentialsPresent,
    forcedDemo,
    active: credentialsPresent && !forcedDemo,
  };
}

// ── OAuth 1.0a (HMAC-SHA1) ────────────────────────────────────────────────

function rfc3986(value) {
  return encodeURIComponent(String(value)).replace(/[!'()*]/g, (char) => {
    return `%${char.charCodeAt(0).toString(16).toUpperCase()}`;
  });
}

function compareStrings(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Build an OAuth 1.0a Authorization header for a GET request.
 * Exported for tests and for reuse in custom adapters.
 */
export function buildOAuthHeader({
  method,
  url,
  query = {},
  clientId,
  clientSecret,
  accessToken,
  accessTokenSecret,
  nonce = crypto.randomBytes(16).toString('hex'),
  timestamp = String(Math.floor(Date.now() / 1000)),
}) {
  const oauthParams = {
    oauth_consumer_key: clientId,
    oauth_nonce: nonce,
    oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: timestamp,
    oauth_token: accessToken,
    oauth_version: '1.0',
  };

  const pairs = [
    ...Object.entries(query).map(([key, value]) => [rfc3986(key), rfc3986(value)]),
    ...Object.entries(oauthParams).map(([key, value]) => [rfc3986(key), rfc3986(value)]),
  ];
  pairs.sort((a, b) => compareStrings(a[0], b[0]) || compareStrings(a[1], b[1]));
  const normalized = pairs.map(([key, value]) => `${key}=${value}`).join('&');

  const baseString = [
    method.toUpperCase(),
    rfc3986(url),
    rfc3986(normalized),
  ].join('&');

  const signingKey = `${rfc3986(clientSecret)}&${rfc3986(accessTokenSecret)}`;
  const signature = crypto.createHmac('sha1', signingKey).update(baseString).digest('base64');

  const headerParams = [...Object.entries(oauthParams), ['oauth_signature', signature]].sort((a, b) =>
    compareStrings(a[0], b[0]),
  );

  return (
    'OAuth ' +
    headerParams.map(([key, value]) => `${rfc3986(key)}="${rfc3986(value)}"`).join(', ')
  );
}

async function garminGet(config, path, query) {
  const url = new URL(`${config.baseUrl}${path}`);
  const stringQuery = {};
  for (const [key, value] of Object.entries(query)) {
    stringQuery[key] = String(value);
    url.searchParams.set(key, String(value));
  }

  const authorization = buildOAuthHeader({
    method: 'GET',
    url: `${config.baseUrl}${path}`,
    query: stringQuery,
    clientId: config.clientId,
    clientSecret: config.clientSecret,
    accessToken: config.accessToken,
    accessTokenSecret: config.accessTokenSecret,
  });

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: authorization,
      Accept: 'application/json',
      'User-Agent': 'StrideRunningDashboard/1.0',
    },
    signal: AbortSignal.timeout(25_000),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    const snippet = body.replace(/\s+/g, ' ').slice(0, 240);
    throw new Error(`Garmin API ${response.status} on ${path}${snippet ? ` — ${snippet}` : ''}`);
  }

  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Garmin API returned invalid JSON on ${path}`);
  }
}

// ── Normalisation helpers ─────────────────────────────────────────────────

function toNumber(...values) {
  for (const value of values) {
    if (value === null || value === undefined || value === '') continue;
    const number = Number(value);
    if (Number.isFinite(number)) return number;
  }
  return null;
}

function round1(value) {
  return Math.round(value * 10) / 10;
}

function round2(value) {
  return Math.round(value * 100) / 100;
}

function localIsoFromEpoch(epochSeconds, offsetSeconds = 0) {
  const local = new Date((epochSeconds + offsetSeconds) * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}T${pad(
    local.getUTCHours(),
  )}:${pad(local.getUTCMinutes())}:${pad(local.getUTCSeconds())}`;
}

function isRunningActivity(rawType) {
  const type = String(rawType ?? '').toUpperCase();
  return type.includes('RUN') || type === 'RUNNING';
}

function inferRunType(summary, distanceKm, paceSec, elevationGain) {
  const raw = String(summary.activityType ?? '').toUpperCase();
  if (raw.includes('TRAIL')) return 'trail';
  if (raw.includes('TRACK') || raw.includes('INTERVAL')) return 'fractionne';
  const gainPerKm = distanceKm > 0 ? elevationGain / distanceKm : 0;
  if (gainPerKm >= 8 && distanceKm >= 10) return 'trail';
  if (paceSec > 0 && paceSec < 268) return 'fractionne';
  if (paceSec > 0 && paceSec < 300) return 'tempo';
  if (paceSec > 0 && paceSec >= 360 && distanceKm < 9) return 'recup';
  if (distanceKm >= 13.5) return 'long';
  return 'endurance';
}

function fallbackTitle(type, localIso) {
  const hour = Number(localIso.slice(11, 13));
  const period = hour < 11 ? 'matinale' : hour >= 18 ? 'du soir' : 'de midi';
  const labels = {
    endurance: `Endurance ${period}`,
    fractionne: `Fractionné ${period}`,
    tempo: `Tempo ${period}`,
    recup: `Footing de récupération`,
    long: `Sortie longue ${period}`,
    trail: `Trail ${period}`,
  };
  return labels[type] ?? `Course ${period}`;
}

function emptyZones() {
  return ZONE_META.map((meta) => ({ zone: meta.zone, label: meta.label, seconds: 0 }));
}

function zoneForHr(hr, maxHr) {
  if (!hr || hr <= 0) return null;
  const ratio = hr / maxHr;
  let zone = 1;
  for (const meta of ZONE_META) {
    if (ratio >= meta.floor) zone = meta.zone;
  }
  return zone;
}

/** Interpolate t/HR/elevation at a fractional position along the stream. */
function sampleAtFraction(streams, fraction) {
  if (streams.length === 0) return null;
  const clamped = Math.min(1, Math.max(0, fraction));
  const pos = clamped * (streams.length - 1);
  const i0 = Math.floor(pos);
  const i1 = Math.min(streams.length - 1, i0 + 1);
  const mix = pos - i0;
  const a = streams[i0];
  const b = streams[i1];
  return {
    t: a.t + (b.t - a.t) * mix,
    hr: a.hr + (b.hr - a.hr) * mix,
    elev: a.elev + (b.elev - a.elev) * mix,
    speed: a.speed + (b.speed - a.speed) * mix,
  };
}

function buildSplits(streams, distanceKm, durationSec) {
  if (!distanceKm || !durationSec || streams.length < 2) return [];
  const fullKm = Math.floor(distanceKm + 1e-9);
  const remainder = distanceKm - fullKm;
  const boundaries = [];
  for (let km = 1; km <= fullKm; km += 1) boundaries.push({ start: km - 1, end: km, partial: false });
  if (remainder > 0.049) boundaries.push({ start: fullKm, end: distanceKm, partial: true });

  const splits = [];
  boundaries.forEach((boundary, index) => {
    const a = sampleAtFraction(streams, boundary.start / distanceKm);
    const b = sampleAtFraction(streams, boundary.end / distanceKm);
    if (!a || !b) return;
    const segDistance = boundary.end - boundary.start;
    const segDuration = Math.max(1, b.t - a.t);
    const avgHr = (a.hr + b.hr) / 2;
    splits.push({
      index: index + 1,
      distanceKm: round2(segDistance),
      durationSec: Math.round(segDuration),
      paceSec: Math.round(segDuration / segDistance),
      hr: Math.round(avgHr),
      elevGain: Math.max(0, Math.round(b.elev - a.elev)),
      partial: boundary.partial,
    });
  });
  return splits;
}

function buildHrZones(streams, durationSec, maxHr) {
  const zones = emptyZones();
  if (streams.length < 2) return zones;
  for (let i = 0; i < streams.length - 1; i += 1) {
    const dt = Math.max(0, streams[i + 1].t - streams[i].t);
    const midHr = (streams[i].hr + streams[i + 1].hr) / 2;
    const zone = zoneForHr(midHr, maxHr);
    if (zone) zones[zone - 1].seconds += dt;
  }
  const total = zones.reduce((sum, zone) => sum + zone.seconds, 0);
  if (total > 0 && durationSec > 0) {
    const factor = durationSec / total;
    zones.forEach((zone) => {
      zone.seconds = Math.round(zone.seconds * factor);
    });
  } else {
    return zones;
  }
  return zones;
}

function downsample(list, maxPoints) {
  if (list.length <= maxPoints) return list;
  const result = [];
  for (let i = 0; i < maxPoints; i += 1) {
    const index = Math.round((i / (maxPoints - 1)) * (list.length - 1));
    result.push(list[index]);
  }
  // Remove consecutive duplicates caused by rounding.
  return result.filter((item, index) => index === 0 || item !== result[index - 1]);
}

function extractList(payload, key) {
  if (Array.isArray(payload)) return payload;
  if (payload && Array.isArray(payload[key])) return payload[key];
  if (payload && payload[key] && Array.isArray(payload[key].values)) return payload[key].values;
  return [];
}

function normalizeSamples(detail, summary, activityStartEpoch, maxHr) {
  const rawSamples = Array.isArray(detail?.samples) ? detail.samples : [];
  if (rawSamples.length === 0) return { streams: [], route: [] };

  const distanceM = toNumber(
    summary.distanceInMeters,
    detail?.summary?.distanceInMeters,
    rawSamples[rawSamples.length - 1]?.totalDistanceInMeters,
  );
  const distanceKm = distanceM ? distanceM / 1000 : 0;
  const durationSec = toNumber(summary.durationInSeconds, detail?.summary?.durationInSeconds) ?? 0;
  const avgHr = toNumber(summary.averageHeartRateInBeatsPerMinute) ?? 0;
  const avgCadence = toNumber(
    summary.averageRunCadenceInStepsPerMinute,
    summary.avgRunCadenceInStepsPerMinute,
    summary.averageBikeCadenceInRoundsPerMinute,
  );
  const fallbackPace = distanceKm > 0 && durationSec > 0 ? durationSec / distanceKm : 0;

  const sorted = [...rawSamples].sort(
    (a, b) => (toNumber(a.startTimeInSeconds) ?? 0) - (toNumber(b.startTimeInSeconds) ?? 0),
  );

  let lastT = 0;
  let previousHr = avgHr;
  let previousElev = 0;
  let previousCadence = avgCadence ?? 0;
  let previousDist = 0;
  let previousCumulativeDist = 0;

  const mapped = sorted.map((sample) => {
    const epoch = toNumber(sample.startTimeInSeconds) ?? activityStartEpoch;
    const t = Math.max(0, epoch - activityStartEpoch);
    const cumulativeDist = toNumber(sample.totalDistanceInMeters);
    if (cumulativeDist != null) {
      previousCumulativeDist = cumulativeDist / 1000;
    }
    const speed = toNumber(sample.speedMetersPerSecond);
    const timerDuration = toNumber(sample.timerDurationInSeconds);
    let dist;
    if (cumulativeDist != null) {
      dist = cumulativeDist / 1000;
    } else if (speed != null && timerDuration != null) {
      dist = timerDuration > 0 ? (speed * timerDuration) / 1000 : previousDist;
      previousCumulativeDist = dist;
    } else {
      dist = previousCumulativeDist;
    }
    previousDist = dist;
    lastT = Math.max(lastT, t);

    const hr = toNumber(sample.heartRate);
    if (hr != null) previousHr = hr;
    const elev = toNumber(sample.elevationInMeters);
    if (elev != null) previousElev = elev;
    const cadence = toNumber(sample.stepsPerMinute, sample.runCadenceInStepsPerMinute);
    if (cadence != null) previousCadence = cadence;

    const pace = speed != null && speed > 0.3 ? 1000 / speed : fallbackPace;
    return {
      t,
      dist,
      hr: previousHr || avgHr || 0,
      pace: pace || 0,
      elev: previousElev,
      cadence: previousCadence || 0,
      speed: speed != null ? speed : pace > 0 ? 1000 / pace : 0,
      lat: toNumber(sample.latitudeInDegree),
      lng: toNumber(sample.longitudeInDegree),
    };
  });

  const totalT = durationSec > 0 ? durationSec : Math.max(1, lastT);
  // Scale timestamps if the device clock samples don't span the full duration.
  const mappedWithTime = mapped.map((sample) => ({
    ...sample,
    t: Math.min(totalT, Math.round(sample.t)),
  }));

  const compact = downsample(mappedWithTime, 140);

  const hrZones = buildHrZones(compact, totalT, maxHr);
  const streams = compact.map((sample) => ({
    t: sample.t,
    dist: round2(sample.dist),
    hr: Math.round(sample.hr),
    pace: round1(sample.pace),
    elev: round1(sample.elev),
    cadence: Math.round(sample.cadence),
    lat: sample.lat ?? 0,
    lng: sample.lng ?? 0,
  }));

  const route = [];
  for (const sample of compact) {
    if (
      sample.lat != null &&
      sample.lng != null &&
      Math.abs(sample.lat) <= 90 &&
      Math.abs(sample.lng) <= 180 &&
      !(sample.lat === 0 && sample.lng === 0)
    ) {
      route.push([Number(sample.lat.toFixed(6)), Number(sample.lng.toFixed(6))]);
    }
  }

  let strideSum = 0;
  let strideCount = 0;
  for (const sample of compact) {
    if (sample.speed > 0.5 && sample.cadence > 40) {
      strideSum += sample.speed / (sample.cadence / 60);
      strideCount += 1;
    }
  }

  return {
    streams,
    route,
    hrZones,
    strideLengthM: strideCount > 0 ? round2(strideSum / strideCount) : null,
  };
}

function normalizeActivity(summary, detail, config) {
  const startEpoch = toNumber(summary.startTimeInSeconds, detail?.summary?.startTimeInSeconds) ?? 0;
  const offset = toNumber(summary.startTimeOffsetInSeconds, detail?.summary?.startTimeOffsetInSeconds) ?? 0;
  const date = localIsoFromEpoch(startEpoch, offset);
  const durationSec = Math.round(
    toNumber(summary.durationInSeconds, summary.movingDurationInSeconds, detail?.summary?.durationInSeconds) ?? 0,
  );
  const distanceM = toNumber(
    summary.distanceInMeters,
    detail?.summary?.distanceInMeters,
    detail?.samples?.at(-1)?.totalDistanceInMeters,
  );
  const distanceKm = round2((distanceM ?? 0) / 1000);
  if (distanceKm <= 0 || durationSec <= 0) return null;

  const paceSec = Math.round(durationSec / distanceKm);
  const elevationGainRaw = toNumber(
    summary.totalElevationGainInMeters,
    summary.elevationGainInMeters,
    detail?.summary?.totalElevationGainInMeters,
  );
  const elevationLossRaw = toNumber(
    summary.totalElevationLossInMeters,
    summary.elevationLossInMeters,
    detail?.summary?.totalElevationLossInMeters,
  );

  const sampleData = detail
    ? normalizeSamples(detail, summary, startEpoch, config.maxHr)
    : { streams: [], route: [], hrZones: emptyZones(), strideLengthM: null };

  let elevationGain = Math.round(elevationGainRaw ?? 0);
  let elevationLoss = Math.round(elevationLossRaw ?? 0);
  if (elevationGainRaw == null && sampleData.streams.length > 1) {
    let gain = 0;
    let loss = 0;
    for (let i = 1; i < sampleData.streams.length; i += 1) {
      const delta = sampleData.streams[i].elev - sampleData.streams[i - 1].elev;
      if (delta > 0) gain += delta;
      else loss += -delta;
    }
    elevationGain = Math.round(gain);
    elevationLoss = Math.round(loss);
  }

  const avgHr = Math.round(
    toNumber(summary.averageHeartRateInBeatsPerMinute, detail?.summary?.averageHeartRateInBeatsPerMinute) ??
      (sampleData.streams.length > 0
        ? sampleData.streams.reduce((sum, point) => sum + point.hr, 0) / sampleData.streams.length
        : 0),
  );
  const sampleMaxHr = sampleData.streams.reduce((max, point) => Math.max(max, point.hr), 0);
  const maxHr = Math.round(
    Math.max(
      toNumber(summary.maxHeartRateInBeatsPerMinute, detail?.summary?.maxHeartRateInBeatsPerMinute) ?? 0,
      sampleMaxHr,
      avgHr,
    ),
  );

  const cadenceRaw = toNumber(
    summary.averageRunCadenceInStepsPerMinute,
    summary.avgRunCadenceInStepsPerMinute,
    summary.averageBikeCadenceInRoundsPerMinute,
    detail?.summary?.averageRunCadenceInStepsPerMinute,
  );
  const cadence =
    cadenceRaw != null
      ? Math.round(cadenceRaw)
      : sampleData.streams.length > 0
        ? Math.round(sampleData.streams.reduce((sum, p) => sum + p.cadence, 0) / sampleData.streams.length) || null
        : null;
  const maxCadenceRaw = toNumber(
    summary.maxRunCadenceInStepsPerMinute,
    summary.maxBikeCadenceInRoundsPerMinute,
  );
  const maxCadence =
    maxCadenceRaw != null
      ? Math.round(maxCadenceRaw)
      : sampleData.streams.length > 0
        ? Math.max(...sampleData.streams.map((p) => p.cadence)) || null
        : null;

  const type = inferRunType(summary, distanceKm, paceSec, elevationGain);
  const title = String(summary.activityName || detail?.summary?.activityName || '').trim() || fallbackTitle(type, date);
  const location = (process.env.GARMIN_LOCATION_LABEL || 'Garmin Connect').trim();
  const calories = Math.round(toNumber(summary.activeKilocalories, summary.calories, summary.totalKilocalories) ?? 0);
  const trainingLoad =
    avgHr > 0 ? Math.round((durationSec / 60) * Math.pow(avgHr / 142, 2) * 1.45) : null;
  const defaultZones = sampleData.hrZones && sampleData.hrZones.some((z) => z.seconds > 0) ? sampleData.hrZones : [];

  return {
    hrMaxReference: config.maxHr,
    id: `garmin-${String(summary.activityId ?? summary.summaryId ?? startEpoch)}`,
    title,
    type,
    date,
    location,
    city: undefined,
    distanceKm,
    durationSec,
    paceSec,
    avgHr,
    maxHr,
    elevationGain,
    elevationLoss,
    calories,
    cadence,
    maxCadence,
    strideLengthM: sampleData.strideLengthM,
    groundContactMs: null,
    verticalOscillationCm: null,
    trainingLoad,
    aerobicTE: null,
    anaerobicTE: null,
    vo2max: null,
    perceivedEffort: null,
    weather: null,
    gear: null,
    notes: '',
    routeName: location,
    route: sampleData.route,
    streams: sampleData.streams,
    splits: buildSplits(sampleData.streams, distanceKm, durationSec),
    hrZones: defaultZones,
    source: 'garmin',
  };
}

/** Merge summary + detail payloads into Stride's Activity model. */
export function normalizeGarminPayloads(summariesPayload, detailsPayload, config) {
  const summaries = extractList(summariesPayload, 'activities').filter((item) =>
    isRunningActivity(item?.activityType ?? item?.summary?.activityType),
  );
  const details = extractList(detailsPayload, 'activityDetails');
  const detailById = new Map();
  for (const detail of details) {
    const id = detail?.activityId;
    if (id != null) detailById.set(String(id), detail);
  }

  const normalized = summaries
    .map((summary) => {
      const merged = summary?.summary ? summary : { ...summary };
      const detail = detailById.get(String(summary.activityId));
      return normalizeActivity(merged, detail, config);
    })
    .filter(Boolean);

  return normalized.sort((a, b) => b.date.localeCompare(a.date));
}

// ── Garmin Connect Personal API (clé API personnelle) ─────────────────────

let personalTokenCache = { cacheKey: '', token: '', expiresAt: 0 };
let personalTokenRequest = null;

/** Forget the cached bearer token (tests, or after a key rotation). */
export function clearPersonalTokenCache() {
  personalTokenCache = { cacheKey: '', token: '', expiresAt: 0 };
  personalTokenRequest = null;
}

function decodeJwtExpiryMs(token) {
  const parts = String(token).split('.');
  if (parts.length < 2) return 0;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(Buffer.from(padded, 'base64').toString('utf8'));
    const exp = Number(payload?.exp);
    return Number.isFinite(exp) && exp > 0 ? exp * 1000 : 0;
  } catch {
    return 0;
  }
}

/**
 * Exchange the personal API key for a short-lived OAuth2 bearer token.
 * Garmin answers with the raw JWT as plain text (sometimes quoted); some
 * gateways wrap it in JSON ({ access_token, expires_in }), which is also handled.
 */
export async function requestPersonalToken(config, { fetchImpl = fetch, now = Date.now() } = {}) {
  const url = `${config.personalBaseUrl}${PERSONAL_TOKEN_PATH}`;
  const response = await fetchImpl(url, {
    method: 'POST',
    headers: { Authorization: `ApiKey ${config.apiKey}`, Accept: '*/*' },
    signal: AbortSignal.timeout(20_000),
  });
  const text = (await response.text()).trim();
  if (!response.ok) {
    const snippet = text.replace(/\s+/g, ' ').slice(0, 160);
    const message = `Garmin token request failed (${response.status})${snippet ? ` — ${snippet}` : ''}`;
    if (response.status === 401 || response.status === 403) {
      throw new GarminAuthError(message, response.status);
    }
    throw new Error(message);
  }

  let token = '';
  let expiresAt = 0;
  if (text.startsWith('{')) {
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      throw new Error('Garmin token response is not valid JSON');
    }
    token = String(json?.access_token ?? json?.accessToken ?? json?.token ?? '').trim();
    const expiresIn = Number(json?.expires_in ?? json?.expiresIn);
    if (Number.isFinite(expiresIn) && expiresIn > 120) expiresAt = now + (expiresIn - 60) * 1000;
  } else {
    token = text.replace(/^"|"$/g, '').trim();
  }
  if (!token || /\s/.test(token)) throw new Error('Garmin token response is empty or malformed');

  const jwtExpiry = decodeJwtExpiryMs(token);
  if (jwtExpiry > 0) expiresAt = Math.max(now + 30_000, jwtExpiry - 60_000);
  else if (!expiresAt) expiresAt = now + PERSONAL_TOKEN_DEFAULT_TTL_MS;
  return { token, expiresAt };
}

/** Cached bearer token; refreshed automatically when missing or expired. */
export async function getPersonalAccessToken(config, { force = false, fetchImpl = fetch, now = Date.now } = {}) {
  const current = now();
  const cacheKey = `${config.personalBaseUrl}|${config.apiKey}`;
  if (
    !force &&
    personalTokenCache.cacheKey === cacheKey &&
    personalTokenCache.token &&
    current < personalTokenCache.expiresAt - 30_000
  ) {
    return personalTokenCache.token;
  }
  if (!force && personalTokenRequest && personalTokenRequest.cacheKey === cacheKey) {
    return personalTokenRequest.promise;
  }
  const promise = requestPersonalToken(config, { fetchImpl, now: current })
    .then((result) => {
      personalTokenCache = { cacheKey, token: result.token, expiresAt: result.expiresAt };
      return result.token;
    })
    .finally(() => {
      if (personalTokenRequest && personalTokenRequest.promise === promise) personalTokenRequest = null;
    });
  personalTokenRequest = { cacheKey, promise };
  return promise;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Extract retry delay from Garmin 429 response.
 * Response body format: {"count":187,"limit":100,"retryInSeconds":33,"rateLimitMetaData":1}
 */
function extractRetryDelay(response) {
  const clone = response.clone ? response.clone() : response;
  return clone.text().catch(() => '').then((body) => {
    try {
      const data = JSON.parse(body);
      if (typeof data.retryInSeconds === 'number' && data.retryInSeconds > 0) {
        return Math.min(data.retryInSeconds, 120) * 1000;
      }
    } catch {
      // Ignore parse errors
    }
    const retryAfter = Number(response.headers?.get?.('retry-after'));
    return Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter, 120) * 1000 : null;
  });
}

async function personalGet(config, path, query = {}, { fetchImpl = fetch, retryDelay = sleep, maxRetries = 3 } = {}) {
  const url = new URL(`${config.personalBaseUrl}${path}`);
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
  }
  let token = await getPersonalAccessToken(config, { fetchImpl });

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const response = await fetchImpl(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(25_000),
    });
    
    if (response.status === 401 && attempt === 0) {
      // Token revoked or expired early: request a fresh one and retry once.
      token = await getPersonalAccessToken(config, { force: true, fetchImpl });
      continue;
    }
    
    if (response.status === 429 && attempt < maxRetries) {
      const waitMs = await extractRetryDelay(response);
      const delay = waitMs ?? Math.min(1000 * Math.pow(2, attempt) + Math.random() * 500, 10000);
      console.warn(`[garmin] Rate limited on ${path} (attempt ${attempt + 1}/${maxRetries + 1}), waiting ${Math.round(delay / 1000)}s`);
      await retryDelay(delay);
      continue;
    }
    
    if (!response.ok) {
      const body = await response.text().catch(() => '');
      const snippet = body.replace(/\s+/g, ' ').slice(0, 240);
      const message = `Garmin Personal API ${response.status} on ${path}${snippet ? ` — ${snippet}` : ''}`;
      // After token refresh (attempt 0), any 401/403 is an auth error
      if (response.status === 401 || response.status === 403) {
        throw new GarminAuthError(message, response.status);
      }
      throw new Error(message);
    }
    
    const text = await response.text();
    if (!text) return {};
    try {
      return JSON.parse(text);
    } catch {
      throw new Error(`Garmin Personal API returned invalid JSON on ${path}`);
    }
  }
  throw new Error(`Garmin Personal API request failed after ${maxRetries + 1} attempts on ${path}`);
}

/** Download a binary resource (original activity file) from the Personal API. */
async function personalGetBuffer(config, path, { fetchImpl = fetch } = {}) {
  const url = new URL(`${config.personalBaseUrl}${path}`);
  let token = await getPersonalAccessToken(config, { fetchImpl });
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const response = await fetchImpl(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}`, Accept: '*/*' },
      signal: AbortSignal.timeout(30_000),
    });
    if (response.status === 401 && attempt === 0) {
      token = await getPersonalAccessToken(config, { force: true, fetchImpl });
      continue;
    }
    if (response.status === 401 || response.status === 403) {
      throw new GarminAuthError(`Garmin Personal API ${response.status} on ${path}`, response.status);
    }
    if (!response.ok) {
      throw new Error(`Garmin Personal API ${response.status} on ${path}`);
    }
    return Buffer.from(await response.arrayBuffer());
  }
  throw new Error(`Garmin Personal API request failed after token refresh on ${path}`);
}

// ── Personal API payload normalisation ────────────────────────────────────

function personalTypeKey(summary) {
  return String(
    summary?.activityType?.typeKey ??
      summary?.activityTypeDTO?.typeKey ??
      summary?.activityType ??
      summary?.sportType ??
      '',
  ).toLowerCase();
}

function isPersonalRunningActivity(summary) {
  const key = personalTypeKey(summary);
  return key.includes('run');
}

function normalizePersonalDate(value) {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})/.exec(value.trim());
  return match ? `${match[1]}T${match[2]}` : null;
}

function personalStartMs(summary) {
  const local = normalizePersonalDate(summary?.startTimeLocal);
  if (local) {
    const ms = new Date(local).getTime();
    if (Number.isFinite(ms)) return ms;
  }
  const begin = toNumber(summary?.beginTimestamp);
  return begin != null ? begin : null;
}

function inferPersonalRunType(summary, distanceKm, paceSec, elevationGain) {
  const typeKey = personalTypeKey(summary);
  const name = String(summary?.activityName ?? '').toLowerCase();
  if (typeKey.includes('trail')) return 'trail';
  if (typeKey.includes('track')) return 'fractionne';
  if (/trail|ultra/.test(name)) return 'trail';
  if (/fractionn|interval|sprint|piste|vma|speed/.test(name)) return 'fractionne';
  if (/tempo|seuil|threshold/.test(name)) return 'tempo';
  if (/r[ée]cup|recup|easy|footing/.test(name) && paceSec >= 340) return 'recup';
  if (/sortie longue|long run|longue/.test(name) && distanceKm >= 12) return 'long';
  return inferRunType({ activityType: typeKey }, distanceKm, paceSec, elevationGain);
}

function personalHrZones(summary) {
  const zones = [1, 2, 3, 4, 5].map((zone) => ({
    zone,
    label: ZONE_META[zone - 1].label,
    seconds: Math.round(toNumber(summary[`hrTimeInZone_${zone}`]) ?? 0),
  }));
  return zones.some((zone) => zone.seconds > 0) ? zones : null;
}

function readDetailColumns(payload) {
  const index = new Map();
  const descriptors = Array.isArray(payload?.metricDescriptors) ? payload.metricDescriptors : [];
  for (const descriptor of descriptors) {
    const key = descriptor?.key;
    const i = Number(descriptor?.metricsIndex);
    if (typeof key === 'string' && Number.isInteger(i) && i >= 0) index.set(key, i);
  }
  const rows = Array.isArray(payload?.activityDetailMetrics) ? payload.activityDetailMetrics : [];
  const pick = (row, ...keys) => {
    for (const key of keys) {
      const i = index.get(key);
      if (i === undefined) continue;
      const value = row?.metrics?.[i];
      if (value === null || value === undefined || value === '') continue;
      const n = Number(value);
      if (Number.isFinite(n)) return n;
    }
    return null;
  };
  return { rows, pick, has: (key) => index.has(key) };
}

function extractPersonalRoute(payload) {
  const dto = payload?.geoPolylineDTO;
  const points = Array.isArray(dto?.polyline) ? dto.polyline : [];
  const route = [];
  const add = (point) => {
    const lat = toNumber(point?.lat);
    const lng = toNumber(point?.lon ?? point?.lng);
    if (lat == null || lng == null) return;
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) return;
    route.push([Number(lat.toFixed(6)), Number(lng.toFixed(6))]);
  };
  if (points.length >= 2) {
    points.forEach(add);
    if (route.length >= 2) return route;
    route.length = 0;
  }
  add(dto?.startPoint);
  add(dto?.endPoint);
  return route.length >= 2 ? route : [];
}

/**
 * Convert the Personal API `/details` payload (columnar `activityDetailMetrics`
 * + `metricDescriptors`) into Stride streams, route, HR zones and stride length.
 */
export function parsePersonalDetails(payload, { distanceKm = 0, durationSec = 0, maxHr = 190, avgHr = 0 } = {}) {
  const routeFromPolyline = extractPersonalRoute(payload);
  const empty = { streams: [], route: routeFromPolyline, hrZones: [], strideLengthM: null };
  if (!payload || typeof payload !== 'object') return empty;
  const { rows: rawRows, pick, has } = readDetailColumns(payload);
  if (rawRows.length === 0) return empty;

  const rows = has('directTimestamp')
    ? [...rawRows].sort((a, b) => (pick(a, 'directTimestamp') ?? 0) - (pick(b, 'directTimestamp') ?? 0))
    : rawRows;
  const fallbackPace = distanceKm > 0 && durationSec > 0 ? durationSec / distanceKm : 300;

  let firstTimestamp = null;
  let previousT = 0;
  let previousDist = 0;
  let previousHr = avgHr > 0 ? avgHr : 0;
  let previousElev = 0;
  let previousCadence = 0;
  let sawDistance = false;
  const samples = [];

  rows.forEach((row, rowIndex) => {
    const timestamp = pick(row, 'directTimestamp');
    if (timestamp != null && firstTimestamp == null) firstTimestamp = timestamp;
    let t;
    if (timestamp != null && firstTimestamp != null) t = (timestamp - firstTimestamp) / 1000;
    else {
      const elapsed = pick(row, 'sumDuration', 'sumElapsedDuration', 'sumMovingDuration');
      t = elapsed != null ? elapsed : rowIndex;
    }
    if (!Number.isFinite(t)) return;
    if (t < previousT) t = previousT;
    if (durationSec > 0) t = Math.min(t, durationSec);
    const dt = Math.max(0, t - previousT);
    previousT = t;

    const distM = pick(row, 'sumDistance');
    const speed = pick(row, 'directSpeed');
    let distKm;
    if (distM != null) {
      distKm = distM / 1000;
      sawDistance = true;
    } else if (speed != null && speed > 0) {
      distKm = previousDist + (speed * dt) / 1000;
    } else {
      distKm = previousDist;
    }
    if (distKm < previousDist) distKm = previousDist;
    const deltaDist = distKm - previousDist;
    const derivedSpeed = dt > 0 && deltaDist > 0 ? (deltaDist * 1000) / dt : null;
    const effectiveSpeed = speed != null ? speed : derivedSpeed;
    previousDist = distKm;

    const hr = pick(row, 'directHeartRate');
    if (hr != null) previousHr = hr;
    const elev = pick(row, 'directElevation');
    if (elev != null) previousElev = elev;
    const cadence = pick(row, 'directDoubleCadence', 'directRunCadence');
    if (cadence != null) previousCadence = cadence;

    const pace = effectiveSpeed != null && effectiveSpeed > 0.3 ? 1000 / effectiveSpeed : fallbackPace;
    const lat = pick(row, 'directLatitude');
    const lng = pick(row, 'directLongitude');
    const hasCoords =
      lat != null &&
      lng != null &&
      Math.abs(lat) <= 90 &&
      Math.abs(lng) <= 180 &&
      !(lat === 0 && lng === 0);

    samples.push({
      t: Math.round(t),
      dist: Math.round(distKm * 1000) / 1000,
      hr: Math.round(previousHr || 0),
      pace: round1(pace),
      elev: round1(previousElev),
      cadence: Math.round(previousCadence || 0),
      speed: effectiveSpeed != null && effectiveSpeed > 0 ? effectiveSpeed : pace > 0 ? 1000 / pace : 0,
      lat: hasCoords ? lat : null,
      lng: hasCoords ? lng : null,
    });
  });

  if (samples.length < 2) return empty;
  // Some devices record speed but not cumulative distance: rebuild a linear distance axis.
  if (!sawDistance && distanceKm > 0 && durationSec > 0) {
    samples.forEach((sample) => {
      sample.dist = round2(distanceKm * Math.min(1, sample.t / durationSec));
    });
  }

  const compact = downsample(samples, 140);
  const hrZones = buildHrZones(compact, durationSec, maxHr);
  const streams = compact.map((sample) => ({
    t: sample.t,
    dist: sample.dist,
    hr: sample.hr,
    pace: sample.pace,
    elev: sample.elev,
    cadence: sample.cadence,
    lat: sample.lat ?? 0,
    lng: sample.lng ?? 0,
  }));

  let route = routeFromPolyline;
  if (route.length === 0) {
    route = [];
    for (const sample of compact) {
      if (sample.lat != null && sample.lng != null) {
        route.push([Number(sample.lat.toFixed(6)), Number(sample.lng.toFixed(6))]);
      }
    }
  }

  let strideSum = 0;
  let strideCount = 0;
  for (const sample of compact) {
    if (sample.speed > 0.5 && sample.cadence > 40) {
      strideSum += sample.speed / (sample.cadence / 60);
      strideCount += 1;
    }
  }

  return {
    streams,
    route,
    hrZones,
    strideLengthM: strideCount > 0 ? round2(strideSum / strideCount) : null,
  };
}

// ── Garmin FIT activity files (GPS track + sensor streams) ────────────────

/** Extract the first `.fit` entry from a Garmin ZIP download (stored or deflated). */
export function extractFitFromZip(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 22) throw new Error('Invalid ZIP archive');
  let eocd = -1;
  const min = Math.max(0, buffer.length - 65557);
  for (let i = buffer.length - 22; i >= min; i -= 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('ZIP end of central directory not found');
  const count = buffer.readUInt16LE(eocd + 10);
  let offset = buffer.readUInt32LE(eocd + 16);
  const entries = [];
  for (let n = 0; n < count; n += 1) {
    if (offset + 46 > buffer.length || buffer.readUInt32LE(offset) !== 0x02014b50) break;
    const method = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.subarray(offset + 46, offset + 46 + nameLength).toString('utf8');
    entries.push({ name, method, compressedSize, localOffset });
    offset += 46 + nameLength + extraLength + commentLength;
  }
  const entry = entries.find((item) => /\.fit$/i.test(item.name)) ?? entries[0];
  if (!entry) throw new Error('No FIT file in Garmin archive');
  const local = entry.localOffset;
  if (local + 30 > buffer.length || buffer.readUInt32LE(local) !== 0x04034b50) {
    throw new Error('Invalid ZIP local header');
  }
  const nameLength = buffer.readUInt16LE(local + 26);
  const extraLength = buffer.readUInt16LE(local + 28);
  const dataStart = local + 30 + nameLength + extraLength;
  const raw = buffer.subarray(dataStart, dataStart + entry.compressedSize);
  if (entry.method === 0) return Buffer.from(raw);
  if (entry.method === 8) return zlib.inflateRawSync(raw);
  throw new Error(`Unsupported ZIP compression method ${entry.method}`);
}

function readFitValue(buffer, pos, size, baseType, littleEndian) {
  if (pos + size > buffer.length) return null;
  switch (baseType) {
    case 0x00: // enum
    case 0x02: // uint8
    case 0x0a: // uint8z
    case 0x0d: {
      // byte
      if (size !== 1) return null;
      const value = buffer.readUInt8(pos);
      if (baseType !== 0x0d && value === 0xff) return null;
      if (baseType === 0x0a && value === 0) return null;
      return value;
    }
    case 0x01: {
      // sint8
      if (size !== 1) return null;
      const value = buffer.readInt8(pos);
      return value === 0x7f ? null : value;
    }
    case 0x83: {
      // sint16
      if (size !== 2) return null;
      const value = littleEndian ? buffer.readInt16LE(pos) : buffer.readInt16BE(pos);
      return value === 0x7fff ? null : value;
    }
    case 0x84: // uint16
    case 0x8b: {
      // uint16z
      if (size !== 2) return null;
      const value = littleEndian ? buffer.readUInt16LE(pos) : buffer.readUInt16BE(pos);
      if (baseType === 0x84 && value === 0xffff) return null;
      return value;
    }
    case 0x85: {
      // sint32
      if (size !== 4) return null;
      const value = littleEndian ? buffer.readInt32LE(pos) : buffer.readInt32BE(pos);
      return value === 0x7fffffff ? null : value;
    }
    case 0x86: // uint32
    case 0x8c: {
      // uint32z
      if (size !== 4) return null;
      const value = littleEndian ? buffer.readUInt32LE(pos) : buffer.readUInt32BE(pos);
      if (baseType === 0x86 && value === 0xffffffff) return null;
      return value;
    }
    case 0x88: {
      // float32
      if (size !== 4) return null;
      const value = littleEndian ? buffer.readFloatLE(pos) : buffer.readFloatBE(pos);
      return Number.isFinite(value) ? value : null;
    }
    case 0x89: {
      // float64
      if (size !== 8) return null;
      const value = littleEndian ? buffer.readDoubleLE(pos) : buffer.readDoubleBE(pos);
      return Number.isFinite(value) ? value : null;
    }
    default:
      return null;
  }
}

const FIT_SEMICIRCLES_TO_DEGREES = 180 / 2147483648;

/**
 * Parse the FIT record messages (global message 20) of an activity file into
 * raw time-stamped samples and a GPS route. Returns null for non-FIT buffers.
 */
export function parseFitFile(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 14) return null;
  const headerSize = buffer.readUInt8(0);
  if (headerSize < 12 || buffer.length < headerSize) return null;
  if (buffer.subarray(8, 12).toString('latin1') !== '.FIT') return null;
  const dataSize = buffer.readUInt32LE(4);
  const end = Math.min(buffer.length, headerSize + dataSize);
  let pos = headerSize;
  const definitions = new Map();
  const records = [];
  let lastTimestamp = null;
  let lastTimeOffset = 0;

  while (pos < end) {
    const header = buffer[pos];
    pos += 1;
    const compressed = (header & 0x80) !== 0;
    const isDefinition = (header & 0x40) !== 0;
    const localType = compressed ? (header >> 5) & 0x03 : header & 0x0f;
    const hasDeveloperData = !compressed && (header & 0x20) !== 0;

    if (isDefinition) {
      if (pos + 5 > end) break;
      pos += 1; // reserved
      const architecture = buffer[pos];
      pos += 1;
      const littleEndian = architecture === 0;
      const globalMessage = littleEndian ? buffer.readUInt16LE(pos) : buffer.readUInt16BE(pos);
      pos += 2;
      const fieldCount = buffer[pos];
      pos += 1;
      const fields = [];
      for (let i = 0; i < fieldCount && pos + 3 <= end; i += 1) {
        fields.push({ number: buffer[pos], size: buffer[pos + 1], baseType: buffer[pos + 2] });
        pos += 3;
      }
      if (hasDeveloperData && pos < end) {
        const devCount = buffer[pos];
        pos += 1 + devCount * 3;
      }
      definitions.set(localType, { globalMessage, littleEndian, fields });
      continue;
    }

    const definition = definitions.get(localType);
    if (!definition) break;
    let timestamp = null;
    if (compressed) {
      const offset = header & 0x1f;
      if (lastTimestamp == null) {
        timestamp = offset;
      } else {
        let delta = offset - lastTimeOffset;
        if (delta < 0) delta += 32;
        timestamp = lastTimestamp + delta;
      }
      lastTimeOffset = offset;
      lastTimestamp = timestamp;
    }
    const values = {};
    for (const field of definition.fields) {
      if (pos + field.size > end) {
        pos = end;
        break;
      }
      const value = readFitValue(buffer, pos, field.size, field.baseType, definition.littleEndian);
      pos += field.size;
      if (value != null) values[field.number] = value;
    }
    if (values[253] != null) {
      timestamp = values[253];
      lastTimestamp = timestamp;
      lastTimeOffset = timestamp & 0x1f;
    }
    if (definition.globalMessage !== 20 || timestamp == null) continue;
    records.push({ timestamp, values });
  }

  if (records.length < 2) return { samples: [], route: [] };
  records.sort((a, b) => a.timestamp - b.timestamp);
  const firstTimestamp = records[0].timestamp;
  const samples = [];
  const route = [];
  let previousT = 0;
  let previousDistM = 0;
  let previousHr = 0;
  let previousElev = 0;
  let previousCadence = 0;
  let lastLat = null;
  let lastLng = null;

  for (const record of records) {
    const { values } = record;
    const t = Math.max(previousT, record.timestamp - firstTimestamp);
    const dt = Math.max(0, t - previousT);
    previousT = t;

    const speed = values[73] != null ? values[73] / 1000 : values[6] != null ? values[6] / 1000 : null;
    let distM;
    if (values[5] != null) {
      distM = values[5] / 100;
    } else if (speed != null) {
      distM = previousDistM + speed * dt;
    } else {
      distM = previousDistM;
    }
    if (distM < previousDistM) distM = previousDistM;
    const deltaDistM = distM - previousDistM;
    const derivedSpeed = dt > 0 && deltaDistM > 0 ? deltaDistM / dt : null;
    const effectiveSpeed = speed != null && speed > 0.3 ? speed : derivedSpeed;
    previousDistM = distM;

    if (values[3] != null) previousHr = values[3];
    const altitude = values[78] != null ? values[78] / 5 - 500 : values[2] != null ? values[2] / 5 - 500 : null;
    if (altitude != null) previousElev = altitude;
    if (values[4] != null) previousCadence = values[4];

    const lat = values[0] != null ? values[0] * FIT_SEMICIRCLES_TO_DEGREES : null;
    const lng = values[1] != null ? values[1] * FIT_SEMICIRCLES_TO_DEGREES : null;
    const hasCoords =
      lat != null &&
      lng != null &&
      Math.abs(lat) <= 90 &&
      Math.abs(lng) <= 180 &&
      !(Math.abs(lat) < 0.0001 && Math.abs(lng) < 0.0001);
    if (hasCoords) {
      const roundedLat = Number(lat.toFixed(6));
      const roundedLng = Number(lng.toFixed(6));
      if (roundedLat !== lastLat || roundedLng !== lastLng) {
        route.push([roundedLat, roundedLng]);
        lastLat = roundedLat;
        lastLng = roundedLng;
      }
    }

    samples.push({
      t: Math.round(t),
      dist: Math.round(distM) / 1000,
      hr: Math.round(previousHr || 0),
      speed: effectiveSpeed != null && effectiveSpeed > 0 ? effectiveSpeed : 0,
      elev: round1(previousElev),
      cadence: Math.round(previousCadence || 0),
      lat: hasCoords ? lat : null,
      lng: hasCoords ? lng : null,
    });
  }
  return { samples, route };
}

/** Extract + parse the FIT file bundled in a Garmin activity ZIP (null on failure). */
export function parseFitFromZip(zipBuffer) {
  try {
    return parseFitFile(extractFitFromZip(zipBuffer));
  } catch {
    return null;
  }
}

function interpolateStreamAtDistance(streams, targetKm) {
  if (streams.length === 0) return null;
  if (targetKm <= streams[0].dist) return { t: streams[0].t, hr: streams[0].hr, elev: streams[0].elev };
  for (let i = 1; i < streams.length; i += 1) {
    const b = streams[i];
    const a = streams[i - 1];
    if (b.dist >= targetKm) {
      const span = b.dist - a.dist;
      const mix = span > 0 ? (targetKm - a.dist) / span : 0;
      return {
        t: a.t + (b.t - a.t) * mix,
        hr: a.hr + (b.hr - a.hr) * mix,
        elev: a.elev + (b.elev - a.elev) * mix,
      };
    }
  }
  const last = streams[streams.length - 1];
  const extension = Math.max(0, targetKm - last.dist);
  const pacePerKm = last.t > 0 && last.dist > 0 ? last.t / last.dist : 0;
  return { t: last.t + extension * pacePerKm, hr: last.hr, elev: last.elev };
}

/** Build per-kilometre splits from streams that carry a cumulative `dist` axis. */
function buildSplitsFromDist(streams, distanceKm, durationSec) {
  if (!distanceKm || !durationSec || !Array.isArray(streams) || streams.length < 2) return null;
  const last = streams[streams.length - 1];
  if (!(last.dist > 0)) return null;
  const fullKm = Math.floor(distanceKm + 1e-9);
  const remainder = distanceKm - fullKm;
  const boundaries = [];
  for (let km = 1; km <= fullKm; km += 1) boundaries.push({ start: km - 1, end: km, partial: false });
  if (remainder > 0.049) boundaries.push({ start: fullKm, end: distanceKm, partial: true });
  const splits = [];
  boundaries.forEach((boundary, index) => {
    const a = interpolateStreamAtDistance(streams, boundary.start);
    const b = interpolateStreamAtDistance(streams, boundary.end);
    if (!a || !b) return;
    const segDistance = boundary.end - boundary.start;
    let segDuration = b.t - a.t;
    if (!(segDuration > 1)) segDuration = Math.max(1, segDistance * (durationSec / distanceKm));
    splits.push({
      index: index + 1,
      distanceKm: round2(segDistance),
      durationSec: Math.round(segDuration),
      paceSec: Math.round(segDuration / segDistance),
      hr: Math.round((a.hr + b.hr) / 2),
      elevGain: Math.max(0, Math.round(b.elev - a.elev)),
      partial: boundary.partial,
    });
  });
  return splits.length > 0 ? splits : null;
}

/**
 * Merge a Personal API activity summary (search result) with its optional
 * `/activity-service/activity/{id}` detail payload and parsed FIT data.
 */
export function normalizePersonalActivity(summary, detailPayload, config, fitData = null) {
  if (!summary || typeof summary !== 'object') return null;
  const detailSummary =
    detailPayload && typeof detailPayload === 'object' && detailPayload.summaryDTO && typeof detailPayload.summaryDTO === 'object'
      ? detailPayload.summaryDTO
      : null;
  if (detailSummary) {
    summary = { ...summary, ...detailSummary };
    if (detailPayload.activityName && !summary.activityName) summary.activityName = detailPayload.activityName;
    if (detailPayload.locationName && !summary.locationName) summary.locationName = detailPayload.locationName;
    if (detailPayload.activityTypeDTO && !summary.activityType) summary.activityType = detailPayload.activityTypeDTO;
  }
  const beginMs = toNumber(summary.beginTimestamp);
  const date =
    normalizePersonalDate(summary.startTimeLocal) ??
    (beginMs != null ? localIsoFromEpoch(Math.floor(beginMs / 1000), 0) : null);
  const distanceKm = round2((toNumber(summary.distance) ?? 0) / 1000);
  const durationSec = Math.round(toNumber(summary.duration, summary.movingDuration, summary.elapsedDuration) ?? 0);
  if (!date || distanceKm <= 0 || durationSec <= 0) return null;

  const paceSec = Math.round(durationSec / distanceKm);
  const summaryAvgHr = toNumber(summary.averageHR, summary.avgHeartRate) ?? 0;
  const fit = fitData && Array.isArray(fitData.samples) && fitData.samples.length > 1 ? fitData : null;
  let samples;
  if (fit) {
    const fallbackPace = durationSec / distanceKm;
    const summaryCadenceHint = toNumber(
      summary.averageRunningCadenceInStepsPerMinute,
      summary.avgRunningCadenceInStepsPerMinute,
      summary.averageRunCadence,
    );
    const rawCadenceValues = fit.samples.map((point) => point.cadence).filter((value) => value > 0);
    const rawCadenceAvg =
      rawCadenceValues.length > 0
        ? rawCadenceValues.reduce((sum, value) => sum + value, 0) / rawCadenceValues.length
        : 0;
    // FIT stores running cadence in cycles/min (strides/min) while Garmin's
    // summary reports steps/min: pick whichever matches the summary better.
    let cadenceFactor = 2;
    if (summaryCadenceHint && rawCadenceAvg > 0) {
      cadenceFactor =
        Math.abs(rawCadenceAvg * 2 - summaryCadenceHint) <= Math.abs(rawCadenceAvg - summaryCadenceHint) ? 2 : 1;
    }
    const mapped = fit.samples.map((point) => ({
      ...point,
      cadence: Math.round(point.cadence * cadenceFactor),
      pace: point.speed > 0 ? round1(1000 / point.speed) : round1(fallbackPace),
    }));
    const compact = downsample(mapped, 200);
    const streams = compact.map((point) => ({
      t: point.t,
      dist: point.dist,
      hr: point.hr,
      pace: point.pace,
      elev: point.elev,
      cadence: point.cadence,
      lat: point.lat ?? 0,
      lng: point.lng ?? 0,
    }));
    let route = Array.isArray(fit.route) && fit.route.length >= 2 ? downsample(fit.route, 1500) : [];
    if (route.length < 2) {
      route = [];
      for (const point of compact) {
        if (point.lat != null && point.lng != null) {
          const coords = [Number(point.lat.toFixed(6)), Number(point.lng.toFixed(6))];
          const lastCoords = route[route.length - 1];
          if (!lastCoords || lastCoords[0] !== coords[0] || lastCoords[1] !== coords[1]) route.push(coords);
        }
      }
    }
    let strideSum = 0;
    let strideCount = 0;
    for (const point of compact) {
      if (point.speed > 0.5 && point.cadence > 40) {
        strideSum += point.speed / (point.cadence / 60);
        strideCount += 1;
      }
    }
    samples = {
      streams,
      route,
      hrZones: buildHrZones(compact, durationSec, config.maxHr),
      strideLengthM: strideCount > 0 ? round2(strideSum / strideCount) : null,
      fromFit: true,
    };
  } else {
    samples = {
      ...parsePersonalDetails(detailPayload, {
        distanceKm,
        durationSec,
        maxHr: config.maxHr,
        avgHr: summaryAvgHr,
      }),
      fromFit: false,
    };
  }

  const summaryGain = toNumber(summary.elevationGain, summary.totalElevationGainInMeters);
  let elevationGain = Math.round(summaryGain ?? 0);
  let elevationLoss = Math.round(toNumber(summary.elevationLoss) ?? 0);
  if (summaryGain == null && samples.streams.length > 1) {
    let gain = 0;
    let loss = 0;
    for (let i = 1; i < samples.streams.length; i += 1) {
      const delta = samples.streams[i].elev - samples.streams[i - 1].elev;
      if (delta > 0) gain += delta;
      else loss += -delta;
    }
    elevationGain = Math.round(gain);
    elevationLoss = Math.round(loss);
  }

  const streamAvgHr =
    samples.streams.length > 0
      ? samples.streams.reduce((sum, point) => sum + point.hr, 0) / samples.streams.length
      : 0;
  const avgHr = Math.round(summaryAvgHr > 0 ? summaryAvgHr : streamAvgHr);
  const streamMaxHr = samples.streams.reduce((max, point) => Math.max(max, point.hr), 0);
  const maxHr = Math.round(Math.max(toNumber(summary.maxHR) ?? 0, streamMaxHr, avgHr));

  const cadenceRaw = toNumber(summary.averageRunningCadenceInStepsPerMinute, summary.avgRunningCadenceInStepsPerMinute);
  const cadence =
    cadenceRaw != null
      ? Math.round(cadenceRaw)
      : samples.streams.length > 0
        ? Math.round(samples.streams.reduce((sum, point) => sum + point.cadence, 0) / samples.streams.length) || null
        : null;
  const maxCadenceRaw = toNumber(summary.maxRunningCadenceInStepsPerMinute, summary.maxRunCadence);
  const maxCadence =
    maxCadenceRaw != null
      ? Math.round(maxCadenceRaw)
      : samples.streams.length > 0
        ? Math.max(...samples.streams.map((point) => point.cadence)) || null
        : null;

  const strideRaw = toNumber(summary.avgStrideLength, summary.averageStrideLength);
  const strideLengthM = strideRaw != null ? round2(strideRaw / 100) : samples.strideLengthM;
  const trainingLoadRaw = toNumber(summary.activityTrainingLoad);
  const trainingLoad =
    trainingLoadRaw != null
      ? Math.round(trainingLoadRaw)
      : avgHr > 0
        ? Math.round((durationSec / 60) * Math.pow(avgHr / 142, 2) * 1.45)
        : null;

  const type = inferPersonalRunType(summary, distanceKm, paceSec, elevationGain);
  const title = String(summary.activityName ?? '').trim() || fallbackTitle(type, date);
  const locationName = String(summary.locationName ?? '').trim();
  const fallbackLocation = (process.env.GARMIN_LOCATION_LABEL || 'Garmin Connect').trim();
  const location = locationName || fallbackLocation;
  const streamZones = Array.isArray(samples.hrZones) ? samples.hrZones : [];
  const hrZones =
    personalHrZones(summary) ??
    (streamZones.some((zone) => zone.seconds > 0) ? streamZones : emptyZones());
  const splits =
    samples.streams.length > 1
      ? (samples.fromFit ? buildSplitsFromDist(samples.streams, distanceKm, durationSec) : null) ??
        buildSplits(
          samples.streams.map((point) => ({
            t: point.t,
            hr: point.hr,
            elev: point.elev,
            speed: point.pace > 0 ? 1000 / point.pace : 0,
          })),
          distanceKm,
          durationSec,
        )
      : [];

  return {
    hrMaxReference: config.maxHr,
    id: `garmin-${String(summary.activityId ?? summary.summaryId ?? date)}`,
    title,
    type,
    date,
    location,
    city: undefined,
    distanceKm,
    durationSec,
    paceSec,
    avgHr,
    maxHr,
    elevationGain,
    elevationLoss,
    calories: Math.round(toNumber(summary.calories, summary.activeKilocalories) ?? 0),
    cadence,
    maxCadence,
    strideLengthM,
    groundContactMs: toNumber(summary.avgGroundContactTime, summary.groundContactTime),
    verticalOscillationCm: toNumber(summary.avgVerticalOscillation, summary.verticalOscillation),
    trainingLoad,
    aerobicTE: toNumber(summary.aerobicTrainingEffect),
    anaerobicTE: toNumber(summary.anaerobicTrainingEffect),
    vo2max: toNumber(summary.vO2MaxValue),
    perceivedEffort: null,
    weather: null,
    gear: null,
    notes: '',
    routeName: location,
    route: samples.route,
    streams: samples.streams,
    splits,
    hrZones,
    source: 'garmin',
  };
}

const PERSONAL_PAGE_LIMIT = 100;
const PERSONAL_DETAIL_CONCURRENCY = 4;

function formatDateParam(date) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Fetch running activities from the Garmin Connect Personal API. */
export async function fetchPersonalActivities(config, { now = new Date(), fetchImpl = fetch, retryDelay } = {}) {
  const nowMs = now.getTime();
  const cutoffMs = nowMs - config.days * 86400 * 1000;
  // Garmin filters on the activity's local date: add a margin on both ends.
  const query = {
    startDate: formatDateParam(new Date(cutoffMs - 2 * 86400 * 1000)),
    endDate: formatDateParam(new Date(nowMs + 2 * 86400 * 1000)),
  };

  const summaries = [];
  for (let start = 0; start < 500; start += PERSONAL_PAGE_LIMIT) {
    console.log(`[garmin] Fetching page ${start / PERSONAL_PAGE_LIMIT + 1}...`);
    const page = await personalGet(
      config,
      '/activitylist-service/activities/search/activities',
      { ...query, start, limit: PERSONAL_PAGE_LIMIT },
      { fetchImpl, retryDelay },
    );
    const items = Array.isArray(page) ? page : [];
    console.log(`[garmin] Page ${start / PERSONAL_PAGE_LIMIT + 1}: ${items.length} items`);
    summaries.push(...items);
    if (items.length < PERSONAL_PAGE_LIMIT) break;
    const oldestTime = personalStartMs(items[items.length - 1]);
    if (oldestTime != null && oldestTime < cutoffMs) break;
  }

  const running = summaries
    .filter((item) => isPersonalRunningActivity(item))
    .filter((item) => {
      const ms = personalStartMs(item);
      return ms == null || ms >= cutoffMs;
    })
    .sort((a, b) => (personalStartMs(b) ?? 0) - (personalStartMs(a) ?? 0))
    .filter((item, index, list) => list.findIndex((other) => other?.activityId === item?.activityId) === index);

  const selected = running.slice(0, config.maxActivities);

  // Return summaries only with a flag indicating if detail is available
  // Details are fetched lazily when viewing a specific activity
  return selected
    .map((summary) => {
      const normalized = normalizePersonalActivity(summary, null, config, null);
      if (!normalized) return null;
      return {
        ...normalized,
        hasDetail: true,
        detailStatus: 'unfetched',
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** Fetch detailed data (streams, splits, HR zones, FIT) for a single activity. */
export async function fetchPersonalActivityDetail(config, activityId, { fetchImpl = fetch, retryDelay = sleep } = {}) {
  const encodedId = encodeURIComponent(String(activityId));
  let detailPayload = null;
  let fitData = null;

  try {
    detailPayload = await personalGet(
      config,
      `/activity-service/activity/${encodedId}`,
      {},
      { fetchImpl, retryDelay },
    );
  } catch (error) {
    console.warn(`[garmin] Résumé détaillé indisponible pour l’activité ${activityId} : ${error.message}`);
  }

  try {
    const zip = await personalGetBuffer(config, `/download-service/files/activity/${encodedId}`, { fetchImpl });
    const fit = parseFitFromZip(zip);
    if (fit && fit.samples.length > 1) fitData = fit;
  } catch (error) {
    console.warn(`[garmin] Fichier FIT indisponible pour l’activité ${activityId} : ${error.message}`);
  }

  return { detailPayload, fitData };
}

/** Fetch user profile from Garmin Personal API. */
export async function fetchPersonalUserProfile(config, { fetchImpl = fetch, retryDelay = sleep } = {}) {
  // Try common user profile endpoints
  const endpoints = [
    '/userprofile-service/userprofile',
    '/userprofile-service/userProfile',
    '/userprofile/userprofile',
  ];

  for (const endpoint of endpoints) {
    try {
      const profile = await personalGet(config, endpoint, {}, { fetchImpl, retryDelay, maxRetries: 1 });
      if (profile && typeof profile === 'object') {
        return {
          displayName: profile.displayName || profile.display_name || profile.name || profile.userName || profile.username,
          firstName: profile.firstName || profile.first_name,
          lastName: profile.lastName || profile.last_name,
          fullName: profile.fullName || profile.full_name,
        };
      }
    } catch (error) {
      // Try next endpoint
      continue;
    }
  }
  return null;
}

/** Fetch raw activity summaries from Personal API (without normalization). */
export async function fetchPersonalSummaries(config, { now = new Date(), fetchImpl = fetch, retryDelay } = {}) {
  const nowMs = now.getTime();
  const cutoffMs = nowMs - config.days * 86400 * 1000;
  const query = {
    startDate: formatDateParam(new Date(cutoffMs - 2 * 86400 * 1000)),
    endDate: formatDateParam(new Date(nowMs + 2 * 86400 * 1000)),
  };

  const summaries = [];
  for (let start = 0; start < 500; start += PERSONAL_PAGE_LIMIT) {
    const page = await personalGet(
      config,
      '/activitylist-service/activities/search/activities',
      { ...query, start, limit: PERSONAL_PAGE_LIMIT },
      { fetchImpl, retryDelay },
    );
    const items = Array.isArray(page) ? page : [];
    summaries.push(...items);
    if (items.length < PERSONAL_PAGE_LIMIT) break;
    const oldestTime = personalStartMs(items[items.length - 1]);
    if (oldestTime != null && oldestTime < cutoffMs) break;
  }

  return summaries
    .filter((item) => isPersonalRunningActivity(item))
    .filter((item) => {
      const ms = personalStartMs(item);
      return ms == null || ms >= cutoffMs;
    })
    .sort((a, b) => (personalStartMs(b) ?? 0) - (personalStartMs(a) ?? 0))
    .filter((item, index, list) => list.findIndex((other) => other?.activityId === item?.activityId) === index)
    .slice(0, config.maxActivities);
}

/** Fetch running activities (and detailed samples when available) from Garmin. */
export async function fetchGarminActivities(config, options = {}) {
  if (config.authMode === 'personal') {
    return fetchPersonalActivities(config, options);
  }

  const { now = new Date() } = options;
  const endSeconds = Math.floor(now.getTime() / 1000);
  const startSeconds = endSeconds - config.days * 86400;
  const query = {
    uploadStartTimeInSeconds: startSeconds,
    uploadEndTimeInSeconds: endSeconds,
  };

  const summariesPayload = await garminGet(config, '/wellness-api/rest/activities', query);

  let detailsPayload = { activityDetails: [] };
  try {
    detailsPayload = await garminGet(config, '/wellness-api/rest/activityDetails', query);
  } catch (error) {
    // Some Garmin apps only have summary access. Keep going with summaries.
    console.warn(`[garmin] activityDetails unavailable, summaries only: ${error.message}`);
  }

  return normalizeGarminPayloads(summariesPayload, detailsPayload, config);
}
