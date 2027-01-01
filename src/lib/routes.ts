import type { LatLng } from '../types';

export type RouteShape = 'loop' | 'eight' | 'lollipop' | 'outback' | 'point';

export interface RouteTheme {
  id: string;
  name: string;
  city: string;
  shape: RouteShape;
  center?: LatLng;
  rx?: number;
  ry?: number;
  angle?: number;
  start?: LatLng;
  end?: LatLng;
  bend?: number;
  laneWidth?: number;
  /** Relative map "size" hint used to pick varied routes for long vs short runs. */
  scale?: 'small' | 'medium' | 'large';
}

/**
 * Curated Paris playgrounds. Routes are generated around real parks and
 * riverside paths so the demo map looks believable on dark CARTO tiles.
 */
export const ROUTE_THEMES: RouteTheme[] = [
  {
    id: 'vincennes',
    name: 'Bois de Vincennes',
    city: 'Paris 12e',
    shape: 'loop',
    center: [48.8328, 2.4345],
    rx: 0.0155,
    ry: 0.0105,
    angle: -0.28,
    scale: 'large',
  },
  {
    id: 'boulogne',
    name: 'Bois de Boulogne',
    city: 'Paris 16e',
    shape: 'loop',
    center: [48.8622, 2.2518],
    rx: 0.0135,
    ry: 0.009,
    angle: 0.38,
    scale: 'large',
  },
  {
    id: 'seine',
    name: 'Quais de Seine',
    city: 'Paris 7e · 1er',
    shape: 'outback',
    start: [48.8582, 2.2932],
    end: [48.8607, 2.3515],
    bend: -0.0011,
    laneWidth: 0.0008,
    scale: 'large',
  },
  {
    id: 'buttes',
    name: 'Buttes-Chaumont',
    city: 'Paris 19e',
    shape: 'loop',
    center: [48.8809, 2.3828],
    rx: 0.0048,
    ry: 0.0032,
    angle: 0.2,
    scale: 'small',
  },
  {
    id: 'montsouris',
    name: 'Parc Montsouris',
    city: 'Paris 14e',
    shape: 'loop',
    center: [48.8227, 2.3378],
    rx: 0.0043,
    ry: 0.0029,
    angle: -0.35,
    scale: 'small',
  },
  {
    id: 'villette',
    name: 'Parc de la Villette',
    city: 'Paris 19e',
    shape: 'eight',
    center: [48.8937, 2.389],
    rx: 0.0068,
    ry: 0.0036,
    angle: 0.12,
    scale: 'medium',
  },
  {
    id: 'luxembourg',
    name: 'Jardin du Luxembourg',
    city: 'Paris 6e',
    shape: 'loop',
    center: [48.8462, 2.3372],
    rx: 0.004,
    ry: 0.0026,
    angle: -0.25,
    scale: 'small',
  },
  {
    id: 'plantes',
    name: 'Jardin des Plantes',
    city: 'Paris 5e',
    shape: 'loop',
    center: [48.8438, 2.3565],
    rx: 0.0058,
    ry: 0.0036,
    angle: 0.42,
    scale: 'medium',
  },
  {
    id: 'canal',
    name: 'Canal Saint-Martin',
    city: 'Paris 10e · 19e',
    shape: 'outback',
    start: [48.8718, 2.3658],
    end: [48.884, 2.3725],
    bend: 0.0007,
    laneWidth: 0.0006,
    scale: 'medium',
  },
  {
    id: 'tuileries',
    name: 'Jardin des Tuileries',
    city: 'Paris 1er',
    shape: 'lollipop',
    center: [48.8635, 2.3275],
    rx: 0.0052,
    ry: 0.0032,
    angle: 0.18,
    scale: 'medium',
  },
  {
    id: 'coulee',
    name: 'Coulée verte René-Dumont',
    city: 'Paris 12e',
    shape: 'point',
    start: [48.8502, 2.373],
    end: [48.8345, 2.4265],
    bend: 0.0022,
    scale: 'large',
  },
  {
    id: 'bergès',
    name: 'Berges de Seine',
    city: 'Paris 15e',
    shape: 'outback',
    start: [48.8502, 2.2845],
    end: [48.8485, 2.328],
    bend: 0.001,
    laneWidth: 0.0007,
    scale: 'medium',
  },
];

export function getRouteTheme(id: string): RouteTheme {
  return ROUTE_THEMES.find((theme) => theme.id === id) ?? ROUTE_THEMES[0];
}

export function getThemesByScale(scale: 'small' | 'medium' | 'large'): RouteTheme[] {
  return ROUTE_THEMES.filter((theme) => theme.scale === scale);
}

interface ShapeOptions {
  seed: number;
  /** When true, direction/shape params are derived from seed for variety. */
  vary?: boolean;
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

function rotate(x: number, y: number, angle: number): [number, number] {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [x * cos - y * sin, x * sin + y * cos];
}

function mapLocal(theme: RouteTheme, x: number, y: number, angle = theme.angle ?? 0): LatLng {
  const [xr, yr] = rotate(x, y, angle);
  const center = theme.center ?? [48.85, 2.35];
  return [center[0] + yr * (theme.ry ?? 0.005), center[1] + xr * (theme.rx ?? 0.008)];
}

/**
 * Returns a point along the theme route for u in [0, 1].
 * Exposed separately so streams and map can share exactly the same geometry.
 */
export function pointOnTheme(theme: RouteTheme, u: number, seed: number): LatLng {
  const rand = mulberry32(seed * 7919 + theme.id.length * 131 + 17);
  const phase = rand() * Math.PI * 2;
  const direction = rand() > 0.5 ? 1 : -1;
  const wobble = 0.07 + rand() * 0.05;
  const angleJitter = (rand() - 0.5) * 0.24;
  const t = Math.min(1, Math.max(0, u));
  const angle = (theme.angle ?? 0) + angleJitter;

  switch (theme.shape) {
    case 'loop': {
      // Leave a small gap so start and finish markers do not overlap.
      const theta = phase + direction * t * Math.PI * 2 * 0.955;
      const radius = 1 + wobble * Math.sin(3 * theta + phase * 0.6) + wobble * 0.45 * Math.cos(5 * theta - phase);
      return mapLocal(theme, Math.cos(theta) * radius, Math.sin(theta) * radius, angle);
    }
    case 'eight': {
      const theta = phase * 0.2 + direction * t * Math.PI * 2 * 0.975;
      const x = Math.sin(theta) * 1.04;
      const y = Math.sin(2 * theta) * 0.52;
      return mapLocal(theme, x, y, angle);
    }
    case 'lollipop': {
      const stemEnd = 0.24;
      if (t < stemEnd) {
        const s = t / stemEnd;
        const x = -1.15 + s * 0.47;
        const y = 0.04 * Math.sin(s * Math.PI);
        return mapLocal(theme, x, y, angle);
      }
      const loopT = (t - stemEnd) / (1 - stemEnd);
      const loopTheta = Math.PI + direction * loopT * Math.PI * 2 * 0.93;
      const loopRadius = 1 + wobble * 0.7 * Math.sin(4 * loopTheta + phase);
      const x = -0.68 + Math.cos(loopTheta) * 0.52 * loopRadius;
      const y = Math.sin(loopTheta) * 0.82 * loopRadius;
      return mapLocal(theme, x, y, angle);
    }
    case 'outback': {
      const A = theme.start ?? [48.85, 2.3];
      const B = theme.end ?? [48.86, 2.34];
      // Flip route direction for roughly half of the sessions.
      const applyDirection = (tt: number) => (direction > 0 ? tt : 1 - tt);
      const tt = applyDirection(t);
      const outbound = tt <= 0.5;
      const s = outbound ? tt * 2 : (1 - tt) * 2;
      const sClamped = Math.min(0.992, Math.max(0.008, s));
      const dx = B[1] - A[1];
      const dy = B[0] - A[0];
      const len = Math.hypot(dx, dy) || 1;
      const perpLng = -dy / len;
      const perpLat = dx / len;
      const lane = (outbound ? 1 : -1) * (theme.laneWidth ?? 0.0012) * (0.35 + 0.65 * Math.sin(Math.PI * sClamped));
      const bend = (theme.bend ?? 0) * Math.sin(Math.PI * sClamped) * (direction > 0 ? 1 : -1);
      const lat = A[0] + (B[0] - A[0]) * sClamped + perpLat * (lane + bend);
      const lng = A[1] + (B[1] - A[1]) * sClamped + perpLng * (lane + bend);
      return [lat, lng];
    }
    case 'point':
    default: {
      const A = direction > 0 ? theme.start ?? [48.85, 2.33] : theme.end ?? [48.84, 2.39];
      const B = direction > 0 ? theme.end ?? [48.84, 2.39] : theme.start ?? [48.85, 2.33];
      const dx = B[1] - A[1];
      const dy = B[0] - A[0];
      const len = Math.hypot(dx, dy) || 1;
      const perpLng = -dy / len;
      const perpLat = dx / len;
      const bend = (theme.bend ?? 0.0015) * Math.sin(Math.PI * t) + 0.00018 * Math.sin(3 * Math.PI * t + phase);
      const lat = A[0] + (B[0] - A[0]) * t + perpLat * bend;
      const lng = A[1] + (B[1] - A[1]) * t + perpLng * bend;
      return [lat, lng];
    }
  }
}

export function makeRoutePoints(theme: RouteTheme, seed: number, count = 121): LatLng[] {
  const points: LatLng[] = [];
  for (let i = 0; i < count; i += 1) {
    const u = count === 1 ? 0 : i / (count - 1);
    points.push(pointOnTheme(theme, u, seed));
  }
  return points;
}

/** SVG-friendly normalisation with latitude correction so routes keep their real proportions. */
export function routeToNormalized(
  points: LatLng[],
  width = 100,
  height = 56,
  padding = 5,
): Array<{ x: number; y: number }> {
  if (points.length === 0) return [];
  const meanLat = points.reduce((sum, p) => sum + p[0], 0) / points.length;
  const lngScale = Math.cos((meanLat * Math.PI) / 180);
  const projected = points.map(([lat, lng]) => ({ x: lng * lngScale, y: -lat }));
  const xs = projected.map((p) => p.x);
  const ys = projected.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = maxX - minX || 1e-9;
  const spanY = maxY - minY || 1e-9;
  const scale = Math.min((width - padding * 2) / spanX, (height - padding * 2) / spanY);
  const offsetX = (width - spanX * scale) / 2;
  const offsetY = (height - spanY * scale) / 2;
  return projected.map((p) => ({
    x: offsetX + (p.x - minX) * scale,
    y: offsetY + (p.y - minY) * scale,
  }));
}

export function routeToSvgPath(
  points: LatLng[],
  width = 100,
  height = 56,
  padding = 5,
): string {
  const normalized = routeToNormalized(points, width, height, padding);
  if (normalized.length === 0) return '';
  return normalized
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(2)} ${point.y.toFixed(2)}`)
    .join(' ');
}

/** Approximate distance in metres between two lat/lng points (haversine). */
export function haversineMeters(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLng = ((b[1] - a[1]) * Math.PI) / 180;
  const lat1 = (a[0] * Math.PI) / 180;
  const lat2 = (b[0] * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Total length of a route in kilometres (for map subtitles). */
export function routeLengthKm(points: LatLng[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    total += haversineMeters(points[i - 1], points[i]);
  }
  return total / 1000;
}
