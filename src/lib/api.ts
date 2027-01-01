import type { Activity, ApiStatus } from '../types';
import { tr } from '../i18n/core';

interface ServerStatus extends ApiStatus {
  credentialsPresent?: boolean;
  forcedDemo?: boolean;
  authMode?: 'personal' | 'health' | 'none';
  days?: number;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function fetchJson<T>(url: string, timeoutMs = 8000): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) {
      let message = tr('Requête {url} échouée ({status})', { url, status: response.status });
      let code: string | undefined;
      try {
        const body = (await response.json()) as { error?: unknown; message?: unknown };
        if (body && typeof body.message === 'string' && body.message.trim()) message = body.message;
        if (body && typeof body.error === 'string' && body.error.trim()) code = body.error;
      } catch {
        // Non-JSON error body: keep the generic message.
      }
      throw new ApiError(message, response.status, code);
    }
    return (await response.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function fetchApiStatus(): Promise<ServerStatus> {
  const status = await fetchJson<ServerStatus>('/api/status', 3500);
  if (!status || typeof status.configured !== 'boolean') {
    throw new ApiError(tr('Réponse /api/status invalide'), 500);
  }
  return status;
}

function isActivityLike(value: unknown): value is Activity {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<Activity>;
  return (
    typeof item.id === 'string' &&
    typeof item.title === 'string' &&
    typeof item.date === 'string' &&
    typeof item.distanceKm === 'number' &&
    typeof item.durationSec === 'number'
  );
}

function sanitizeActivity(raw: Activity): Activity {
  return {
    ...raw,
    streams: Array.isArray(raw.streams) ? raw.streams : [],
    splits: Array.isArray(raw.splits) ? raw.splits : [],
    hrZones: Array.isArray(raw.hrZones) ? raw.hrZones : [],
    route: Array.isArray(raw.route) ? raw.route : [],
    cadence: raw.cadence ?? null,
    maxCadence: raw.maxCadence ?? null,
    strideLengthM: raw.strideLengthM ?? null,
    groundContactMs: raw.groundContactMs ?? null,
    verticalOscillationCm: raw.verticalOscillationCm ?? null,
    trainingLoad: raw.trainingLoad ?? null,
    aerobicTE: raw.aerobicTE ?? null,
    anaerobicTE: raw.anaerobicTE ?? null,
    vo2max: raw.vo2max ?? null,
    perceivedEffort: raw.perceivedEffort ?? null,
    weather: raw.weather ?? null,
    gear: raw.gear ?? null,
    notes: raw.notes ?? '',
    routeName: raw.routeName ?? raw.location ?? '',
    elevationGain: raw.elevationGain ?? 0,
    elevationLoss: raw.elevationLoss ?? 0,
    calories: raw.calories ?? 0,
    maxHr: raw.maxHr ?? raw.avgHr ?? 0,
  };
}

export async function fetchGarminActivities(refresh = false): Promise<Activity[]> {
  const payload = await fetchJson<{ source?: string; activities?: unknown[] }>(
    `/api/activities${refresh ? '?refresh=1' : ''}`,
    30000,
  );
  if (!payload || !Array.isArray(payload.activities)) {
    throw new ApiError(tr('Réponse /api/activities invalide'), 500);
  }
  return payload.activities.filter(isActivityLike).map(sanitizeActivity);
}

export async function fetchActivityDetail(activityId: string): Promise<Activity> {
  const payload = await fetchJson<{ source?: string; activity?: unknown }>(`/api/activities/${encodeURIComponent(activityId)}`, 30000);
  if (!payload || !payload.activity) {
    throw new ApiError(tr('Activité introuvable'), 404);
  }
  if (!isActivityLike(payload.activity)) {
    throw new ApiError(tr('Données d\'activité invalides'), 500);
  }
  return sanitizeActivity(payload.activity);
}

export async function fetchUserProfile(): Promise<{ displayName: string; firstName?: string; lastName?: string } | null> {
  try {
    const payload = await fetchJson<{ source?: string; profile?: { displayName: string; firstName?: string; lastName?: string } }>('/api/profile', 10000);
    if (payload && payload.profile && payload.profile.displayName) {
      return payload.profile;
    }
  } catch {
    // Ignore errors, return null
  }
  return null;
}
