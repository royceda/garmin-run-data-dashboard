import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import http from 'node:http';
import zlib from 'node:zlib';
import {
  GarminAuthError,
  buildOAuthHeader,
  clearPersonalTokenCache,
  fetchGarminActivities,
  getGarminConfig,
  looksLikePersonalApiKey,
  normalizeGarminPayloads,
  normalizePersonalActivity,
  parseFitFromZip,
  parsePersonalDetails,
  requestPersonalToken,
} from './garmin.mjs';

const PERSONAL_KEY_ENV = { GARMIN_PERSONAL_API_KEY: 'test-key' };

describe('getGarminConfig', () => {
  it('reports missing credentials and falls back to demo mode', () => {
    const config = getGarminConfig({});

    expect(config.active).toBe(false);
    expect(config.credentialsPresent).toBe(false);
    expect(config.forcedDemo).toBe(false);
    expect(config.authMode).toBe('none');
    expect(config.missing).toEqual(['GARMIN_PERSONAL_API_KEY']);
    expect(config.baseUrl).toBe('https://apis.garmin.com');
    expect(config.personalBaseUrl).toBe('https://personal.connectapi.garmin.com');
    expect(config.days).toBe(90);
    expect(config.maxHr).toBe(190);
    expect(config.detailLimit).toBeLessThanOrEqual(config.maxActivities);
  });

  it('activates the Personal API with a single personal API key', () => {
    const config = getGarminConfig({ GARMIN_PERSONAL_API_KEY: '  my-key  ' });

    expect(config.authMode).toBe('personal');
    expect(config.active).toBe(true);
    expect(config.credentialsPresent).toBe(true);
    expect(config.missing).toEqual([]);
    expect(config.apiKey).toBe('my-key');
  });

  it('accepts the GARMIN_API_KEY alias and prefers the personal key over OAuth keys', () => {
    expect(getGarminConfig({ GARMIN_API_KEY: 'alias-key' }).authMode).toBe('personal');
    expect(getGarminConfig({ GARMIN_API_KEY: 'alias-key' }).apiKey).toBe('alias-key');

    const both = getGarminConfig({
      GARMIN_PERSONAL_API_KEY: 'personal-key',
      GARMIN_CLIENT_ID: 'id',
      GARMIN_CLIENT_SECRET: 'secret',
      GARMIN_ACCESS_TOKEN: 'token',
      GARMIN_ACCESS_TOKEN_SECRET: 'token-secret',
    });
    expect(both.authMode).toBe('personal');
    expect(both.apiKey).toBe('personal-key');
  });

  it('keeps OAuth 1.0a Health API mode when only the four partner keys are present', () => {
    const config = getGarminConfig({
      GARMIN_CLIENT_ID: 'id',
      GARMIN_CLIENT_SECRET: 'secret',
      GARMIN_ACCESS_TOKEN: 'token',
      GARMIN_ACCESS_TOKEN_SECRET: 'token-secret',
    });

    expect(config.authMode).toBe('health');
    expect(config.active).toBe(true);
    expect(config.credentialsPresent).toBe(true);
    expect(config.missing).toEqual([]);
  });

  it('treats blank values as missing credentials', () => {
    const config = getGarminConfig({
      GARMIN_CLIENT_ID: 'id',
      GARMIN_CLIENT_SECRET: '   ',
      GARMIN_ACCESS_TOKEN: 'token',
      GARMIN_ACCESS_TOKEN_SECRET: '',
    });

    expect(config.active).toBe(false);
    expect(config.authMode).toBe('none');
    expect(config.missing).toEqual(['GARMIN_PERSONAL_API_KEY']);
  });

  it('honours the forced-demo flag without losing credentials', () => {
    const config = getGarminConfig({
      GARMIN_PERSONAL_API_KEY: 'personal-key',
      GARMIN_DEMO: 'true',
    });

    expect(config.credentialsPresent).toBe(true);
    expect(config.forcedDemo).toBe(true);
    expect(config.active).toBe(false);
  });

  it('clamps days, HR max, activity limits, normalises the base URLs and trims secrets', () => {
    const config = getGarminConfig({
      GARMIN_CLIENT_ID: '  id  ',
      GARMIN_CLIENT_SECRET: ' secret ',
      GARMIN_ACCESS_TOKEN: ' token ',
      GARMIN_ACCESS_TOKEN_SECRET: ' token-secret ',
      GARMIN_DAYS: '9999',
      GARMIN_MAX_HR: '40',
      GARMIN_API_BASE_URL: 'https://example.test///',
      GARMIN_PERSONAL_API_BASE_URL: 'https://personal.example.test///',
      GARMIN_MAX_ACTIVITIES: '20',
      GARMIN_DETAIL_LIMIT: '8',
    });

    expect(config.clientId).toBe('id');
    expect(config.days).toBe(1095);
    expect(config.maxHr).toBe(120);
    expect(config.baseUrl).toBe('https://example.test');
    expect(config.personalBaseUrl).toBe('https://personal.example.test');
    expect(config.maxActivities).toBe(20);
    expect(config.detailLimit).toBe(8);

    const low = getGarminConfig({ GARMIN_DAYS: '-4', GARMIN_MAX_HR: '400' });
    expect(low.days).toBe(1);
    expect(low.maxHr).toBe(230);

    const invalid = getGarminConfig({ GARMIN_DAYS: 'abc', GARMIN_MAX_HR: 'abc' });
    expect(invalid.days).toBe(90);
    expect(invalid.maxHr).toBe(190);
  });
});

describe('buildOAuthHeader', () => {
  // Reference vector from the X (Twitter) OAuth 1.0a "Creating a signature" documentation.
  const vector = {
    method: 'POST',
    url: 'https://api.x.com/1.1/statuses/update.json',
    query: {
      include_entities: 'true',
      status: 'Hello Ladies + Gentlemen, a signed OAuth request!',
    },
    clientId: 'xvz1evFS4wEEPTGEFPHBog',
    clientSecret: 'kAcSOqF21Fu85e7zjz7ZN2U4ZRhfV3WpwPAoE3Z7kBw',
    accessToken: '370773112-GmHxMAgYyLbNEtIKZeRNFsMKPR9EyMZeS9weJAEb',
    accessTokenSecret: 'LswwdoUaIvS8ltyTt5jkRh4J50vUPVVHtR2YPi5kE',
    nonce: 'kYjzVBB8Y0ZFabxSWbWovY3uYSQ2pTgmZeNu2VS4cg',
    timestamp: '1318622958',
  };

  it('matches the reference HMAC-SHA1 signature vector', () => {
    const header = buildOAuthHeader(vector);

    expect(header).toContain('oauth_signature="Ls93hJiZbQ3akF3HF3x1Bz8%2FzU4%3D"');
    expect(header).toContain('oauth_consumer_key="xvz1evFS4wEEPTGEFPHBog"');
    expect(header).toContain('oauth_nonce="kYjzVBB8Y0ZFabxSWbWovY3uYSQ2pTgmZeNu2VS4cg"');
    expect(header).toContain('oauth_signature_method="HMAC-SHA1"');
    expect(header).toContain('oauth_timestamp="1318622958"');
    expect(header).toContain('oauth_token="370773112-GmHxMAgYyLbNEtIKZeRNFsMKPR9EyMZeS9weJAEb"');
    expect(header).toContain('oauth_version="1.0"');
    expect(header.startsWith('OAuth ')).toBe(true);
  });

  it('sorts and percent-encodes header parameters', () => {
    const header = buildOAuthHeader({ ...vector, method: 'GET', nonce: "a!b'c(d)*", timestamp: '42' });
    const keys = header
      .replace(/^OAuth /, '')
      .split(', ')
      .map((entry) => entry.split('=')[0]);

    expect(keys).toEqual([...keys].sort());
    expect(header).toContain('oauth_nonce="a%21b%27c%28d%29%2A"');
    expect(header).toContain('oauth_signature_method="HMAC-SHA1"');
  });

  it('changes the signature when the query or method changes', () => {
    const base = buildOAuthHeader(vector);
    const otherQuery = buildOAuthHeader({ ...vector, query: { ...vector.query, status: 'Hello' } });
    const otherMethod = buildOAuthHeader({ ...vector, method: 'GET' });

    expect(otherQuery).not.toBe(base);
    expect(otherMethod).not.toBe(base);
  });
});

describe('normalizeGarminPayloads', () => {
  const config = getGarminConfig({});
  const activityStart = Math.floor(Date.UTC(2027, 0, 10, 8, 0, 0) / 1000);

  function makeSummary(overrides = {}) {
    return {
      activityId: 1001,
      activityName: 'Footing matinal',
      activityType: 'RUNNING',
      startTimeInSeconds: activityStart,
      startTimeOffsetInSeconds: 3600,
      durationInSeconds: 1770,
      distanceInMeters: 6000,
      averageHeartRateInBeatsPerMinute: 148,
      maxHeartRateInBeatsPerMinute: 165,
      totalElevationGainInMeters: 42,
      totalElevationLossInMeters: 40,
      activeKilocalories: 380,
      averageRunCadenceInStepsPerMinute: 172,
      ...overrides,
    };
  }

  function makeDetail(overrides = {}) {
    const samples = [];
    for (let i = 0; i <= 18; i += 1) {
      samples.push({
        startTimeInSeconds: activityStart + i * 100,
        totalDistanceInMeters: (6000 * i) / 18,
        elevationInMeters: 35 + i * 0.5,
        heartRate: 135 + i * 1.5,
        speedMetersPerSecond: 3.333,
        stepsPerMinute: 170 + (i % 3),
        latitudeInDegree: 48.85 + i * 0.0003,
        longitudeInDegree: 2.35 + i * 0.0002,
      });
    }
    return {
      activityId: 1001,
      summary: { distanceInMeters: 6000, durationInSeconds: 1770 },
      samples,
      ...overrides,
    };
  }

  it('normalizes running activities and ignores other sports', () => {
    const payload = [
      makeSummary(),
      makeSummary({ activityId: 1002, activityType: 'CYCLING', activityName: 'Vélo' }),
      makeSummary({ activityId: 1003, activityType: 'TRAIL_RUNNING', activityName: 'Trail', totalElevationGainInMeters: 400 }),
    ];

    const activities = normalizeGarminPayloads(payload, { activityDetails: [makeDetail()] }, config);

    expect(activities).toHaveLength(2);
    expect(activities.map((activity) => activity.source)).toEqual(['garmin', 'garmin']);
    expect(activities.some((activity) => activity.title === 'Vélo')).toBe(false);
  });

  it('merges activity details: streams, route, splits and HR zones', () => {
    const [activity] = normalizeGarminPayloads([makeSummary()], { activityDetails: [makeDetail()] }, config);

    expect(activity.id).toBe('garmin-1001');
    expect(activity.title).toBe('Footing matinal');
    expect(activity.type).toBe('tempo'); // 4:55/km pace sits between the tempo and interval thresholds.
    expect(activity.distanceKm).toBe(6);
    expect(activity.durationSec).toBe(1770);
    expect(activity.paceSec).toBe(295);
    expect(activity.avgHr).toBe(148);
    expect(activity.maxHr).toBeGreaterThanOrEqual(165);
    expect(activity.elevationGain).toBe(42);
    expect(activity.elevationLoss).toBe(40);
    expect(activity.calories).toBe(380);
    expect(activity.cadence).toBe(172);
    expect(activity.trainingLoad).toBeGreaterThan(0);
    expect(activity.streams.length).toBeGreaterThan(2);
    expect(activity.route.length).toBeGreaterThan(2);
    expect(activity.route[0]).toEqual([48.85, 2.35]);
    expect(activity.hrZones).toHaveLength(5);
    expect(activity.hrZones.reduce((sum, zone) => sum + zone.seconds, 0)).toBeGreaterThan(0);
    expect(activity.splits.length).toBeGreaterThanOrEqual(6);
    expect(activity.splits[0].index).toBe(1);
    expect(activity.splits[0].paceSec).toBeGreaterThan(250);
    expect(activity.strideLengthM).toBeGreaterThan(0.8);
    expect(activity.source).toBe('garmin');
  });

  it('still produces a usable activity when no detail payload exists', () => {
    const [activity] = normalizeGarminPayloads([makeSummary({ activityType: 'RUNNING', distanceInMeters: 10000, durationInSeconds: 3300 })], null, config);

    expect(activity.streams).toEqual([]);
    expect(activity.route).toEqual([]);
    expect(activity.splits).toEqual([]);
    expect(activity.hrZones.reduce((sum, zone) => sum + zone.seconds, 0)).toBe(0);
    expect(activity.location).toBe('Garmin Connect');
    expect(activity.type).toBe('endurance'); // 5:30/km is an easy endurance pace.
  });

  it('sorts activities from newest to oldest and skips invalid records', () => {
    const payload = {
      activities: [
        makeSummary({ activityId: 1, startTimeInSeconds: activityStart - 86400 }),
        makeSummary({ activityId: 2, startTimeInSeconds: activityStart + 86400 }),
        makeSummary({ activityId: 3, distanceInMeters: 0 }),
        makeSummary({ activityId: 4, durationInSeconds: 0 }),
      ],
    };

    const activities = normalizeGarminPayloads(payload, {}, config);

    expect(activities.map((activity) => activity.id)).toEqual(['garmin-2', 'garmin-1']);
    expect(activities[0].date > activities[1].date).toBe(true);
  });

  it('applies the configured timezone offset to the local date', () => {
    const [activity] = normalizeGarminPayloads(
      [makeSummary({ startTimeInSeconds: Date.UTC(2027, 0, 10, 23, 30, 0) / 1000, startTimeOffsetInSeconds: 7200 })],
      {},
      config,
    );

    expect(activity.date).toBe('2027-01-11T01:30:00');
  });

  it('derives fallback titles and elevation from streams when summaries omit them', () => {
    const summary = makeSummary({
      activityId: 2001,
      activityName: '',
      totalElevationGainInMeters: null,
      totalElevationLossInMeters: null,
      averageHeartRateInBeatsPerMinute: null,
      maxHeartRateInBeatsPerMinute: null,
      averageRunCadenceInStepsPerMinute: null,
      activeKilocalories: null,
      startTimeOffsetInSeconds: 0,
      startTimeInSeconds: activityStart,
      distanceInMeters: null,
    });
    const detail = makeDetail({ activityId: 2001 });

    const [activity] = normalizeGarminPayloads([summary], { activityDetails: [detail] }, config);

    expect(activity.title).toMatch(/Endurance|Fractionné|Tempo|Footing|Sortie|Trail|Course/);
    expect(activity.distanceKm).toBe(6);
    expect(activity.elevationGain).toBeGreaterThan(0);
    expect(activity.avgHr).toBeGreaterThan(0);
    expect(activity.calories).toBe(0);
  });
});

// ── Garmin Connect Personal API ───────────────────────────────────────────

function makeJwt(expSeconds) {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ exp: expSeconds, sub: 'runner' })).toString('base64url');
  return `${header}.${payload}.signature`;
}

function makePersonalSummary(overrides = {}) {
  return {
    activityId: 5001,
    activityName: 'Footing matinal',
    activityType: { typeId: 1, typeKey: 'running' },
    startTimeLocal: '2027-01-10 08:00:00',
    distance: 6000,
    duration: 1770,
    averageSpeed: 3.39,
    averageHR: 148,
    maxHR: 168,
    elevationGain: 42,
    elevationLoss: 40,
    calories: 380,
    averageRunningCadenceInStepsPerMinute: 172,
    maxRunningCadenceInStepsPerMinute: 181,
    avgStrideLength: 105,
    avgGroundContactTime: 262,
    avgVerticalOscillation: 8.2,
    aerobicTrainingEffect: 3.2,
    anaerobicTrainingEffect: 0.4,
    activityTrainingLoad: 95.4,
    vO2MaxValue: 52,
    locationName: 'Bois de Vincennes',
    hrTimeInZone_1: 120,
    hrTimeInZone_2: 900,
    hrTimeInZone_3: 400,
    hrTimeInZone_4: 200,
    hrTimeInZone_5: 150,
    ...overrides,
  };
}

function makePersonalDetails(activityId, { distanceM = 6000, durationSec = 1770, points = 19 } = {}) {
  const descriptors = [
    { metricsIndex: 0, key: 'directTimestamp', unit: { key: 'gmt' } },
    { metricsIndex: 1, key: 'sumDistance', unit: { key: 'meter' } },
    { metricsIndex: 2, key: 'directSpeed', unit: { key: 'mPerSecond' } },
    { metricsIndex: 3, key: 'directHeartRate', unit: { key: 'bpm' } },
    { metricsIndex: 4, key: 'directElevation', unit: { key: 'meter' } },
    { metricsIndex: 5, key: 'directDoubleCadence', unit: { key: 'stepsPerMinute' } },
    { metricsIndex: 6, key: 'directLatitude', unit: { key: 'degree' } },
    { metricsIndex: 7, key: 'directLongitude', unit: { key: 'degree' } },
  ];
  const startMs = Date.UTC(2027, 0, 10, 7, 0, 0);
  const rows = [];
  for (let i = 0; i < points; i += 1) {
    const ratio = i / (points - 1);
    rows.push({
      metrics: [
        startMs + ratio * durationSec * 1000,
        ratio * distanceM,
        distanceM / durationSec,
        135 + ratio * 25,
        35 + ratio * 10,
        170 + (i % 3),
        48.85 + ratio * 0.01,
        2.35 + ratio * 0.008,
      ],
    });
  }
  return {
    activityId,
    metricDescriptors: descriptors,
    activityDetailMetrics: rows,
    geoPolylineDTO: {
      startPoint: { lat: 48.85, lon: 2.35 },
      endPoint: { lat: 48.86, lon: 2.358 },
      polyline: [
        { lat: 48.85, lon: 2.35 },
        { lat: 48.855, lon: 2.354 },
        { lat: 48.86, lon: 2.358 },
      ],
    },
  };
}


function makePersonalDetailPayload(activityId) {
  const summary = makePersonalSummary({ activityId });
  return {
    activityId,
    activityName: summary.activityName,
    activityTypeDTO: summary.activityType,
    locationName: summary.locationName,
    summaryDTO: {
      startTimeLocal: summary.startTimeLocal,
      distance: summary.distance,
      duration: summary.duration,
      averageSpeed: summary.averageSpeed,
      averageHR: summary.averageHR,
      maxHR: summary.maxHR,
      elevationGain: summary.elevationGain,
      elevationLoss: summary.elevationLoss,
      averageRunCadence: 86,
      maxRunCadence: 90,
      calories: summary.calories,
    },
    splitSummaries: [],
  };
}

/** Build a minimal FIT activity (5 GPS+HR records over 6 km) wrapped in a ZIP. */
function makeFitZip({ points = 5, distanceM = 6000, durationSec = 1770 } = {}) {
  // Definition message: local type 0, little-endian, global message 20 (record).
  const fields = [
    [253, 4, 0x86], // timestamp
    [0, 4, 0x85], // position_lat
    [1, 4, 0x85], // position_long
    [2, 2, 0x84], // altitude
    [3, 1, 0x02], // heart_rate
    [4, 1, 0x02], // cadence
    [5, 4, 0x86], // distance (cm)
    [6, 2, 0x84], // speed (mm/s)
  ];
  const parts = [];
  const def = Buffer.alloc(6 + fields.length * 3);
  def[0] = 0x40;
  def[2] = 0;
  def.writeUInt16LE(20, 3);
  def[5] = fields.length;
  fields.forEach(([num, size, base], i) => {
    def[6 + i * 3] = num;
    def[7 + i * 3] = size;
    def[8 + i * 3] = base;
  });
  parts.push(def);
  const startTs = 1_000_000;
  for (let i = 0; i < points; i += 1) {
    const ratio = i / (points - 1);
    const rec = Buffer.alloc(1 + 4 + 4 + 4 + 2 + 1 + 1 + 4 + 2);
    rec[0] = 0x00;
    let o = 1;
    rec.writeUInt32LE(startTs + Math.round(ratio * durationSec), o);
    o += 4;
    rec.writeInt32LE(Math.round((48.85 + ratio * 0.01) * (2 ** 31 / 180)), o);
    o += 4;
    rec.writeInt32LE(Math.round((2.35 + ratio * 0.008) * (2 ** 31 / 180)), o);
    o += 4;
    rec.writeUInt16LE(Math.round((35 + ratio * 10 + 500) * 5), o);
    o += 2;
    rec.writeUInt8(Math.round(140 + ratio * 40), o);
    o += 1;
    rec.writeUInt8(86, o);
    o += 1;
    rec.writeUInt32LE(Math.round(ratio * distanceM * 100), o);
    o += 4;
    rec.writeUInt16LE(3000, o);
    parts.push(rec);
  }
  const data = Buffer.concat(parts);
  const header = Buffer.alloc(14);
  header[0] = 14;
  header[1] = 0x20;
  header.writeUInt16LE(2100, 2);
  header.writeUInt32LE(data.length, 4);
  header.write('.FIT', 8, 'latin1');
  const fit = Buffer.concat([header, data]);

  const name = Buffer.from('activity.fit');
  const compressed = zlib.deflateRawSync(fit);
  const crc = zlib.crc32(fit);
  const local = Buffer.alloc(30 + name.length);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(8, 8);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(compressed.length, 18);
  local.writeUInt32LE(fit.length, 22);
  local.writeUInt16LE(name.length, 26);
  name.copy(local, 30);
  const central = Buffer.alloc(46 + name.length);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt16LE(8, 10);
  central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(compressed.length, 20);
  central.writeUInt32LE(fit.length, 24);
  central.writeUInt16LE(name.length, 28);
  central.writeUInt32LE(0, 42);
  name.copy(central, 46);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(1, 8);
  eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(central.length, 12);
  eocd.writeUInt32LE(local.length + compressed.length, 16);
  return Buffer.concat([local, compressed, central, eocd]);
}

describe('FIT activity files', () => {
  it('extracts and parses GPS, HR, cadence and distance from a zipped FIT file', () => {
    const fit = parseFitFromZip(makeFitZip());
    expect(fit).not.toBeNull();
    expect(fit.samples).toHaveLength(5);
    expect(fit.samples[0].t).toBe(0);
    expect(fit.samples.at(-1).t).toBe(1770);
    expect(fit.samples.at(-1).dist).toBeCloseTo(6, 5);
    expect(fit.samples[0].hr).toBe(140);
    expect(fit.samples.at(-1).hr).toBe(180);
    expect(fit.samples[0].cadence).toBe(86);
    expect(fit.samples[0].speed).toBeCloseTo(3, 2);
    expect(fit.samples[0].lat).toBeCloseTo(48.85, 4);
    expect(fit.samples[0].lng).toBeCloseTo(2.35, 4);
    expect(fit.route).toHaveLength(5);
    expect(parseFitFromZip(Buffer.from('not a zip'))).toBeNull();
  });

  it('normalizes an activity from summary + FIT data into streams, splits and zones', () => {
    const config = getGarminConfig({ ...PERSONAL_KEY_ENV, GARMIN_MAX_HR: '190' });
    const activity = normalizePersonalActivity(
      makePersonalSummary({
        activityId: 7,
        hrTimeInZone_1: undefined,
        hrTimeInZone_2: undefined,
        hrTimeInZone_3: undefined,
        hrTimeInZone_4: undefined,
        hrTimeInZone_5: undefined,
      }),
      makePersonalDetailPayload(7),
      config,
      parseFitFromZip(makeFitZip()),
    );
    expect(activity.streams).toHaveLength(5);
    expect(activity.streams.at(-1).dist).toBeCloseTo(6, 5);
    expect(activity.route).toHaveLength(5);
    expect(activity.splits).toHaveLength(6);
    expect(activity.splits[0].paceSec).toBe(295);
    expect(activity.splits.every((split) => Number.isFinite(split.paceSec) && split.paceSec > 0)).toBe(true);
    expect(activity.hrZones.reduce((sum, zone) => sum + zone.seconds, 0)).toBeGreaterThan(0);
    expect(activity.strideLengthM).toBeGreaterThan(0.5);
    expect(activity.cadence).toBe(172);
    // FIT cadence is in cycles/min in these samples; normalization doubles it to match the summary.
    expect(activity.streams[0].cadence).toBe(172);
  });
});

describe('requestPersonalToken', () => {
  it('exchanges the API key for a bearer token sent as plain-text JWT', async () => {
    const token = makeJwt(Math.floor(Date.now() / 1000) + 3600);
    let seen = null;
    const fetchImpl = async (url, init) => {
      seen = { url, init };
      return new Response(token, { status: 200, headers: { 'Content-Type': 'text/plain' } });
    };
    const config = getGarminConfig(PERSONAL_KEY_ENV);
    const result = await requestPersonalToken(config, { fetchImpl });

    expect(seen.url).toBe(
      'https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token',
    );
    expect(seen.init.method).toBe('POST');
    expect(seen.init.headers.Authorization).toBe('ApiKey test-key');
    expect(result.token).toBe(token);
    expect(result.expiresAt).toBeGreaterThan(Date.now() + 3000 * 1000);
  });

  it('also accepts JSON token payloads and quotes', async () => {
    const fetchImpl = async () =>
      new Response(JSON.stringify({ access_token: 'json-token', expires_in: 3600 }), { status: 200 });
    const result = await requestPersonalToken(getGarminConfig(PERSONAL_KEY_ENV), { fetchImpl, now: 1_000_000 });
    expect(result.token).toBe('json-token');
    expect(result.expiresAt).toBe(1_000_000 + 3540 * 1000);

    const quoted = async () => new Response('"quoted-token"', { status: 200 });
    const second = await requestPersonalToken(getGarminConfig(PERSONAL_KEY_ENV), { fetchImpl: quoted, now: 0 });
    expect(second.token).toBe('quoted-token');
    expect(second.expiresAt).toBeGreaterThan(0);
  });

  it('surfaces a clear error when the key is refused', async () => {
    const fetchImpl = async () => new Response('Unauthorized', { status: 401 });
    const error = await requestPersonalToken(getGarminConfig(PERSONAL_KEY_ENV), { fetchImpl }).catch((e) => e);
    expect(error).toBeInstanceOf(GarminAuthError);
    expect(error.message).toMatch(/Garmin token request failed \(401\)/);
    expect(error.code).toBe('garmin_auth_failed');
    expect(error.status).toBe(401);
  });

  it('flags data calls refused after a token refresh as auth errors', async () => {
    clearPersonalTokenCache();
    let tokenCalls = 0;
    const fetchImpl = async (url) => {
      if (String(url).includes('/token')) {
        tokenCalls += 1;
        return new Response('plain-token', { status: 200 });
      }
      return new Response('', { status: 401 });
    };
    const config = getGarminConfig({ ...PERSONAL_KEY_ENV, GARMIN_PERSONAL_API_BASE_URL: 'https://personal.example.test' });
    const error = await fetchGarminActivities(config, {
      fetchImpl,
      now: new Date(2027, 0, 13, 10, 0, 0),
    }).catch((e) => e);
    expect(tokenCalls).toBe(2);
    expect(error).toBeInstanceOf(GarminAuthError);
    expect(error.code).toBe('garmin_auth_failed');
  });

  it('detects keys that do not match the Garmin GCDC_ format', () => {
    expect(looksLikePersonalApiKey(`GCDC_${'a'.repeat(123)}`)).toBe(true);
    const dotted = 'GCDC_ffbae1e2-cdef-4280-a7b2-820efcb766a0.e67df3cb-aa50-4ec6-ac46-37455623f4df.abcDEF1234567890.2187480831';
    expect(looksLikePersonalApiKey(dotted)).toBe(true);
    expect(looksLikePersonalApiKey('test-key')).toBe(false);
    expect(looksLikePersonalApiKey('CDC_abc.def/ghi')).toBe(false);
    expect(looksLikePersonalApiKey(`"GCDC_${'a'.repeat(123)}"`)).toBe(false);
    expect(looksLikePersonalApiKey('')).toBe(false);
    expect(getGarminConfig({ GARMIN_PERSONAL_API_KEY: 'CDC_abc.def/ghi' }).personalKeyFormatOk).toBe(false);
    expect(getGarminConfig({ GARMIN_PERSONAL_API_KEY: `GCDC_${'a'.repeat(123)}` }).personalKeyFormatOk).toBe(true);
    expect(getGarminConfig({}).personalKeyFormatOk).toBeNull();
  });
});

describe('parsePersonalDetails', () => {
  it('reads the columnar details payload into streams, route, zones and stride length', () => {
    const result = parsePersonalDetails(makePersonalDetails(5001), {
      distanceKm: 6,
      durationSec: 1770,
      maxHr: 190,
      avgHr: 148,
    });

    expect(result.streams.length).toBe(19);
    expect(result.streams[0].t).toBe(0);
    expect(result.streams.at(-1).t).toBe(1770);
    expect(result.streams.at(-1).dist).toBeCloseTo(6, 1);
    expect(result.streams[0].pace).toBeGreaterThan(280);
    expect(result.streams[0].pace).toBeLessThan(310);
    expect(result.streams[0].cadence).toBe(170);
    expect(result.streams[0].hr).toBe(135);
    expect(result.streams[0].elev).toBe(35);
    expect(result.route).toEqual([
      [48.85, 2.35],
      [48.855, 2.354],
      [48.86, 2.358],
    ]);
    expect(result.hrZones).toHaveLength(5);
    expect(result.hrZones.reduce((sum, zone) => sum + zone.seconds, 0)).toBeGreaterThan(1700);
    expect(result.strideLengthM).toBeGreaterThan(0.8);
  });

  it('falls back to stream coordinates and reconstructed distance when columns are missing', () => {
    const payload = {
      metricDescriptors: [
        { metricsIndex: 0, key: 'directHeartRate' },
        { metricsIndex: 1, key: 'directSpeed' },
        { metricsIndex: 2, key: 'sumDuration' },
        { metricsIndex: 3, key: 'directLatitude' },
        { metricsIndex: 4, key: 'directLongitude' },
      ],
      activityDetailMetrics: [
        { metrics: [140, 3, 0, 48.85, 2.35] },
        { metrics: [145, 3, 300, 48.86, 2.36] },
        { metrics: [150, 3, 600, 48.87, 2.37] },
      ],
    };
    const result = parsePersonalDetails(payload, { distanceKm: 2, durationSec: 600, maxHr: 190, avgHr: 145 });

    expect(result.streams).toHaveLength(3);
    expect(result.streams[2].dist).toBeCloseTo(2, 2);
    expect(result.streams[1].t).toBe(300);
    expect(result.route).toEqual([
      [48.85, 2.35],
      [48.86, 2.36],
      [48.87, 2.37],
    ]);
  });

  it('returns empty data for payloads without samples', () => {
    const result = parsePersonalDetails({ metricDescriptors: [], activityDetailMetrics: [] }, { distanceKm: 5 });
    expect(result).toEqual({ streams: [], route: [], hrZones: [], strideLengthM: null });
    expect(parsePersonalDetails(null, {}).streams).toEqual([]);
  });
});

describe('normalizePersonalActivity', () => {
  const config = getGarminConfig(PERSONAL_KEY_ENV);

  it('merges an activity summary and its details', () => {
    const activity = normalizePersonalActivity(makePersonalSummary(), makePersonalDetails(5001), config);

    expect(activity.id).toBe('garmin-5001');
    expect(activity.title).toBe('Footing matinal');
    expect(activity.source).toBe('garmin');
    expect(activity.date).toBe('2027-01-10T08:00:00');
    expect(activity.type).toBe('tempo'); // 4:55/km
    expect(activity.distanceKm).toBe(6);
    expect(activity.durationSec).toBe(1770);
    expect(activity.paceSec).toBe(295);
    expect(activity.avgHr).toBe(148);
    expect(activity.maxHr).toBe(168);
    expect(activity.elevationGain).toBe(42);
    expect(activity.elevationLoss).toBe(40);
    expect(activity.calories).toBe(380);
    expect(activity.cadence).toBe(172);
    expect(activity.maxCadence).toBe(181);
    expect(activity.strideLengthM).toBe(1.05);
    expect(activity.groundContactMs).toBe(262);
    expect(activity.verticalOscillationCm).toBe(8.2);
    expect(activity.trainingLoad).toBe(95);
    expect(activity.aerobicTE).toBe(3.2);
    expect(activity.anaerobicTE).toBe(0.4);
    expect(activity.vo2max).toBe(52);
    expect(activity.location).toBe('Bois de Vincennes');
    expect(activity.streams.length).toBe(19);
    expect(activity.route.length).toBe(3);
    expect(activity.splits.length).toBeGreaterThanOrEqual(6);
    expect(activity.hrZones.map((zone) => zone.seconds)).toEqual([120, 900, 400, 200, 150]);
    expect(activity.hrMaxReference).toBe(190);
  });

  it('works from the summary alone when details are unavailable', () => {
    const activity = normalizePersonalActivity(
      makePersonalSummary({ activityName: '', hrTimeInZone_1: 0, hrTimeInZone_2: 0, hrTimeInZone_3: 0, hrTimeInZone_4: 0, hrTimeInZone_5: 0 }),
      null,
      config,
    );

    expect(activity.streams).toEqual([]);
    expect(activity.route).toEqual([]);
    expect(activity.splits).toEqual([]);
    expect(activity.hrZones).toHaveLength(5);
    expect(activity.hrZones.every((zone) => zone.seconds === 0)).toBe(true);
    expect(activity.title).toMatch(/Endurance|Fractionné|Tempo|Footing|Sortie|Trail|Course/);
  });

  it('maps Garmin sport keys and activity names to Stride run types', () => {
    const trail = normalizePersonalActivity(
      makePersonalSummary({ activityType: { typeKey: 'trail_running' }, activityName: 'Trail du matin', distance: 12000 }),
      null,
      config,
    );
    expect(trail.type).toBe('trail');

    const track = normalizePersonalActivity(
      makePersonalSummary({ activityType: { typeKey: 'track_running' }, activityName: 'Piste' }),
      null,
      config,
    );
    expect(track.type).toBe('fractionne');

    const longRun = normalizePersonalActivity(
      makePersonalSummary({ activityName: 'Sortie longue', distance: 18000, duration: 5940 }),
      null,
      config,
    );
    expect(longRun.type).toBe('long');
  });

  it('rejects activities without distance, duration or date', () => {
    expect(normalizePersonalActivity(makePersonalSummary({ distance: 0 }), null, config)).toBeNull();
    expect(normalizePersonalActivity(makePersonalSummary({ duration: 0 }), null, config)).toBeNull();
    expect(normalizePersonalActivity({ ...makePersonalSummary(), startTimeLocal: '', beginTimestamp: null }, null, config)).toBeNull();
  });
});

describe('Personal API HTTP flow', () => {
  let server;
  let baseUrl;
  let tokenCalls = 0;
  let listCalls = 0;
  let detailCalls = 0;
  let downloadCalls = 0;
  let expireNextDataCall = false;
  let listPayload = [];

  beforeAll(async () => {
    server = http.createServer((req, res) => {
      const url = new URL(req.url, baseUrl);
      if (req.method === 'POST' && url.pathname === '/personalapitoken-service/personal-api/personal-api-key/token') {
        tokenCalls += 1;
        if (req.headers.authorization !== 'ApiKey test-key') {
          res.writeHead(401, { 'Content-Type': 'text/plain' });
          res.end('Unauthorized');
          return;
        }
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        res.end(makeJwt(Math.floor(Date.now() / 1000) + 3600));
        return;
      }
      if (!req.headers.authorization?.startsWith('Bearer ')) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end('{"error":"missing token"}');
        return;
      }
      if (expireNextDataCall) {
        expireNextDataCall = false;
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end('{"error":"token revoked"}');
        return;
      }
      if (url.pathname === '/activitylist-service/activities/search/activities') {
        listCalls += 1;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(listPayload));
        return;
      }
      const detailMatch = /^\/activity-service\/activity\/(\d+)$/.exec(url.pathname);
      if (detailMatch) {
        detailCalls += 1;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(makePersonalDetailPayload(Number(detailMatch[1]))));
        return;
      }
      const downloadMatch = /^\/download-service\/files\/activity\/(\d+)$/.exec(url.pathname);
      if (downloadMatch) {
        downloadCalls += 1;
        res.writeHead(200, { 'Content-Type': 'application/x-zip-compressed' });
        res.end(makeFitZip());
        return;
      }
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end('{"error":"not found"}');
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(() => {
    clearPersonalTokenCache();
    tokenCalls = 0;
    listCalls = 0;
    detailCalls = 0;
    downloadCalls = 0;
    expireNextDataCall = false;
    listPayload = [
      makePersonalSummary({ activityId: 101, startTimeLocal: '2027-01-10 08:00:00' }),
      makePersonalSummary({ activityId: 102, activityType: { typeKey: 'cycling' }, startTimeLocal: '2027-01-11 08:00:00' }),
      makePersonalSummary({ activityId: 103, startTimeLocal: '2026-01-01 08:00:00' }), // older than the 30-day window
      makePersonalSummary({ activityId: 104, activityType: { typeKey: 'trail_running' }, startTimeLocal: '2027-01-12 09:00:00' }),
    ];
  });

  it('exchanges the key once, lists running activities (details fetched lazily)', async () => {
    const config = getGarminConfig({
      GARMIN_PERSONAL_API_KEY: 'test-key',
      GARMIN_PERSONAL_API_BASE_URL: baseUrl,
      GARMIN_DAYS: '30',
    });
    const now = new Date(2027, 0, 13, 10, 0, 0);

    const activities = await fetchGarminActivities(config, { now });

    expect(tokenCalls).toBe(1);
    expect(listCalls).toBe(1);
    // Details are now fetched lazily on demand, not during initial sync
    expect(detailCalls).toBe(0);
    expect(downloadCalls).toBe(0);
    expect(activities.map((activity) => activity.id)).toEqual(['garmin-104', 'garmin-101']);
    expect(activities.every((activity) => activity.source === 'garmin')).toBe(true);
    expect(activities[0].type).toBe('trail');
    // Streams, route, splits are empty until detail is fetched
    expect(activities[1].streams).toEqual([]);
    expect(activities[1].route).toEqual([]);
    expect(activities[1].splits).toEqual([]);
    expect(activities[1].detailStatus).toBe('unfetched');
    expect(activities[1].hasDetail).toBe(true);

    // Second fetch reuses the cached bearer token.
    await fetchGarminActivities(config, { now });
    expect(tokenCalls).toBe(1);
    expect(listCalls).toBe(2);
    expect(detailCalls).toBe(0);
    expect(downloadCalls).toBe(0);
  });

  it('refreshes the token and retries once after a 401', async () => {
    const config = getGarminConfig({
      GARMIN_PERSONAL_API_KEY: 'test-key',
      GARMIN_PERSONAL_API_BASE_URL: baseUrl,
      GARMIN_DAYS: '30',
    });
    expireNextDataCall = true;

    const activities = await fetchGarminActivities(config, { now: new Date(2027, 0, 13, 10, 0, 0) });

    expect(tokenCalls).toBe(2);
    expect(activities).toHaveLength(2);
  });

  it('keeps the summary-only activity when a details call fails', async () => {
    const config = getGarminConfig({
      GARMIN_PERSONAL_API_KEY: 'test-key',
      GARMIN_PERSONAL_API_BASE_URL: baseUrl,
      GARMIN_DAYS: '30',
      GARMIN_DETAIL_LIMIT: '0',
    });

    const activities = await fetchGarminActivities(config, { now: new Date(2027, 0, 13, 10, 0, 0) });

    expect(detailCalls).toBe(0);
    expect(activities).toHaveLength(2);
    expect(activities[0].streams).toEqual([]);
    expect(activities[0].distanceKm).toBe(6);
  });

  it('sends paging and date-range parameters and skips non-running summaries', async () => {
    let lastQuery = null;
    const fetchImpl = async (url, init) => {
      if (String(url).includes('/token')) {
        return new Response('plain-token', { status: 200 });
      }
      lastQuery = new URL(String(url)).searchParams;
      if (String(url).includes('/search/activities')) {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      return new Response('{}', { status: 200 });
    };
    const config = getGarminConfig({ ...PERSONAL_KEY_ENV, GARMIN_PERSONAL_API_BASE_URL: 'https://personal.example.test', GARMIN_DAYS: '10' });
    const activities = await fetchGarminActivities(config, { now: new Date(Date.UTC(2027, 0, 13, 12, 0, 0)), fetchImpl });

    expect(activities).toEqual([]);
    expect(lastQuery.get('start')).toBe('0');
    expect(lastQuery.get('limit')).toBe('100');
    expect(lastQuery.get('startDate')).toBe('2027-01-01');
    expect(lastQuery.get('endDate')).toBe('2027-01-15');
  });
});
