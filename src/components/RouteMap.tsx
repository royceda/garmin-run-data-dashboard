import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Maximize2, Minimize2 } from 'lucide-react';
import { useI18n } from '../i18n';
import type { Activity, LatLng } from '../types';

interface RouteMapProps {
  activity: Activity;
  className?: string;
}

// Esri Dark Gray Canvas: free basemap without API key (tiles are cached up to zoom 16).
const TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}';
const TILE_ATTRIBUTION =
  'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors';

const PACE_SCALE: Array<{ stop: number; rgb: [number, number, number] }> = [
  { stop: 0, rgb: [212, 255, 63] },
  { stop: 0.5, rgb: [255, 184, 77] },
  { stop: 1, rgb: [255, 107, 74] },
];

function paceToColor(ratio: number): string {
  const t = Math.min(1, Math.max(0, ratio));
  let lower = PACE_SCALE[0];
  let upper = PACE_SCALE[PACE_SCALE.length - 1];
  for (let i = 0; i < PACE_SCALE.length - 1; i += 1) {
    if (t >= PACE_SCALE[i].stop && t <= PACE_SCALE[i + 1].stop) {
      lower = PACE_SCALE[i];
      upper = PACE_SCALE[i + 1];
      break;
    }
  }
  const span = upper.stop - lower.stop || 1;
  const local = (t - lower.stop) / span;
  const channel = (index: number) =>
    Math.round(lower.rgb[index] + (upper.rgb[index] - lower.rgb[index]) * local);
  return `rgb(${channel(0)}, ${channel(1)}, ${channel(2)})`;
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const index = Math.min(sorted.length - 1, Math.max(0, Math.round((sorted.length - 1) * p)));
  return sorted[index];
}

interface Segment {
  from: LatLng;
  to: LatLng;
  color: string;
}

interface BuildSegmentsResult {
  segments: Segment[];
  hasPaceGradient: boolean;
  downsampledRoute: LatLng[];
}

function buildSegments(activity: Activity): BuildSegmentsResult {
  const { route, streams } = activity;
  
  // Downsample route for performance (max 300 points)
  const maxPoints = 300;
  const downsampledRoute = route.length > maxPoints
    ? route.filter((_, i) => i % Math.ceil(route.length / maxPoints) === 0)
    : route;
  
  const validPaces = streams
    .map((point) => point.pace)
    .filter((pace) => Number.isFinite(pace) && pace >= 140 && pace <= 900)
    .sort((a, b) => a - b);

  const hasPaceGradient = validPaces.length >= 6 && downsampledRoute.length >= 3;
  const fast = hasPaceGradient ? percentile(validPaces, 0.12) : 0;
  const slow = hasPaceGradient ? percentile(validPaces, 0.88) : 0;
  const spread = Math.max(1, slow - fast);
  const fallbackColor = '#d4ff3f';

  const nearestPace = (streamIndex: number): number | null => {
    const direct = streams[streamIndex]?.pace;
    if (Number.isFinite(direct) && direct >= 140 && direct <= 900) return direct;
    for (let delta = 1; delta < streams.length; delta += 1) {
      const before = streams[streamIndex - delta]?.pace;
      if (Number.isFinite(before) && before >= 140 && before <= 900) return before;
      const after = streams[streamIndex + delta]?.pace;
      if (Number.isFinite(after) && after >= 140 && after <= 900) return after;
    }
    return null;
  };

  const segments: Segment[] = [];
  for (let i = 1; i < downsampledRoute.length; i += 1) {
    let color = fallbackColor;
    if (hasPaceGradient && streams.length > 0) {
      const fraction = (i - 0.5) / (downsampledRoute.length - 1);
      const streamIndex = Math.min(
        streams.length - 1,
        Math.max(0, Math.round(fraction * (streams.length - 1))),
      );
      const pace = nearestPace(streamIndex);
      if (pace != null) {
        color = paceToColor((pace - fast) / spread * 0.82 + 0.09);
      }
    }
    segments.push({ from: downsampledRoute[i - 1], to: downsampledRoute[i], color });
  }

  return { segments, hasPaceGradient, downsampledRoute };
}

export function RouteMap({ activity, className }: RouteMapProps) {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [tileIssue, setTileIssue] = useState(false);
  const [ready, setReady] = useState(false);
  const route = activity.route;

  const { segments, hasPaceGradient, downsampledRoute } = useMemo(() => buildSegments(activity), [activity]);

  const fitRoute = useCallback(() => {
    const map = mapRef.current;
    if (!map || route.length === 0) return;
    if (route.length === 1) {
      map.setView(route[0], 15);
      return;
    }
    const bounds = L.latLngBounds(route.map(([lat, lng]) => L.latLng(lat, lng)));
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 16 });
  }, [route]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || route.length < 2) return;

    setReady(false);
    setTileIssue(false);

    const map = L.map(container, {
      zoomControl: false,
      attributionControl: true,
      scrollWheelZoom: false,
      doubleClickZoom: true,
      minZoom: 3,
      maxZoom: 19,
      zoomSnap: 0.25,
    });
    mapRef.current = map;

    // Dark Esri basemap: free, no API token required.
    let tileErrors = 0;
    const tiles = L.tileLayer(TILE_URL, {
      maxNativeZoom: 16,
      maxZoom: 19,
      attribution: TILE_ATTRIBUTION,
      crossOrigin: true,
    });
    tiles.on('tileerror', () => {
      tileErrors += 1;
      if (tileErrors >= 4) setTileIssue(true);
    });
    tiles.addTo(map);

    // Casing gives the pace-coloured line contrast against the dark basemap.
    L.polyline(downsampledRoute, {
      color: '#05080c',
      weight: 10,
      opacity: 0.72,
      lineCap: 'round',
      lineJoin: 'round',
      interactive: false,
    }).addTo(map);

    if (segments.length <= 260) {
      for (const segment of segments) {
        L.polyline([segment.from, segment.to], {
          color: segment.color,
          weight: 5,
          opacity: 0.95,
          lineCap: 'round',
          lineJoin: 'round',
          interactive: false,
        }).addTo(map);
      }
    } else {
      L.polyline(downsampledRoute, {
        color: '#d4ff3f',
        weight: 5,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
      }).addTo(map);
    }

    const startIcon = L.divIcon({
      className: 'stride-pin-wrap',
      html: '<span class="stride-pin stride-pin--start"><span class="stride-pin__core"></span></span>',
      iconSize: [26, 26],
      iconAnchor: [13, 13],
    });
    const finishIcon = L.divIcon({
      className: 'stride-pin-wrap',
      html: '<span class="stride-pin stride-pin--finish"><span class="stride-pin__core"></span></span>',
      iconSize: [26, 26],
      iconAnchor: [13, 13],
    });

    const first = route[0];
    const last = route[route.length - 1];
    L.marker(first, { icon: startIcon, keyboard: false, interactive: false, zIndexOffset: 500 }).addTo(map);
    L.marker(last, { icon: finishIcon, keyboard: false, interactive: false, zIndexOffset: 500 }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    fitRoute();
    setReady(true);

    const frame = window.requestAnimationFrame(() => {
      map.invalidateSize();
      fitRoute();
    });

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.invalidateSize();
          })
        : null;
    observer?.observe(container);

    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      map.off();
      map.remove();
      mapRef.current = null;
    };
    // Re-create the map only when the activity or its geometry changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activity.id]);

  useEffect(() => {
    if (!expanded) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setExpanded(false);
    };
    document.addEventListener('keydown', onKeyDown);
    const timer = window.setTimeout(() => {
      mapRef.current?.invalidateSize();
    }, 220);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(timer);
    };
  }, [expanded]);

  if (route.length < 2) {
    return (
      <div className={`route-map route-map--empty ${className ?? ''}`}>
        <div className="route-map__empty-inner">
          <Crosshair size={24} aria-hidden="true" />
          <strong>{t('Pas de trace GPS')}</strong>
          <span>{t('Cette sortie ne contient pas de coordonnées exploitables.')}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`route-map ${expanded ? 'route-map--expanded' : ''} ${className ?? ''}`}
      role="group"
      aria-label={t('Carte du parcours {name}', { name: activity.routeName || activity.title })}
    >
      <div ref={containerRef} className="route-map__canvas" aria-label={t('Fond de carte interactif')} />

      {!ready && (
        <div className="route-map__loading" aria-hidden="true">
          <span className="route-map__spinner" />
        </div>
      )}

      {tileIssue && (
        <div className="route-map__tile-warning" role="status">
          {t('Fond de carte indisponible — le tracé reste visible.')}
        </div>
      )}

      <div className="route-map__badge">
        <span className="route-map__badge-dot" aria-hidden="true" />
        {activity.routeName || activity.location || t('Parcours')}
      </div>

      <div className="route-map__actions">
        <button
          type="button"
          className="map-btn"
          onClick={fitRoute}
          aria-label={t('Recentrer la carte sur le parcours')}
          title={t('Recentrer')}
        >
          <Crosshair size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="map-btn"
          onClick={() => setExpanded((value) => !value)}
          aria-label={expanded ? t('Réduire la carte') : t('Agrandir la carte en plein écran')}
          title={expanded ? t('Réduire') : t('Plein écran')}
        >
          {expanded ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}
        </button>
      </div>

      <div className="route-map__legend" aria-hidden="true">
        <span className="route-map__legend-marker route-map__legend-marker--start" />
        <span>{t('Départ')}</span>
        <span className="route-map__legend-marker route-map__legend-marker--finish" />
        <span>{t('Arrivée')}</span>
        {hasPaceGradient && (
          <>
            <span className="route-map__legend-sep" />
            <span>{t('Rapide')}</span>
            <span className="route-map__legend-scale" />
            <span>{t('Lent')}</span>
          </>
        )}
      </div>
    </div>
  );
}
