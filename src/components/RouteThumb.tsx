import { useId, type CSSProperties } from 'react';
import type { LatLng } from '../types';
import { routeToNormalized, routeToSvgPath } from '../lib/routes';

interface RouteThumbProps {
  points: LatLng[];
  className?: string;
  strokeWidth?: number;
  showMarkers?: boolean;
  /** Optional accent colour. Defaults to currentColor. */
  color?: string;
  glow?: boolean;
  width?: number;
  height?: number;
}

/**
 * Lightweight SVG silhouette of a GPS route. Used on cards, rows and lists:
 * no tiles, no network, crisp at every size.
 */
export function RouteThumb({
  points,
  className,
  strokeWidth = 2.2,
  showMarkers = true,
  color,
  glow = false,
  width = 100,
  height = 56,
}: RouteThumbProps) {
  const gradientId = `route-${useId().replace(/:/g, '')}`;
  if (!points || points.length < 2) {
    return (
      <svg viewBox={`0 0 ${width} ${height}`} className={className} aria-hidden="true">
        <line
          x1={width * 0.2}
          y1={height * 0.55}
          x2={width * 0.8}
          y2={height * 0.45}
          stroke="currentColor"
          strokeOpacity="0.25"
          strokeWidth={strokeWidth}
          strokeDasharray="3 5"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  const d = routeToSvgPath(points, width, height, 7);
  const normalized = routeToNormalized(points, width, height, 7);
  const start = normalized[0];
  const end = normalized[normalized.length - 1];
  const stroke = color ?? `url(#${gradientId})`;
  const style = { color: color ?? undefined } as CSSProperties;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      style={style}
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.55" />
          <stop offset="55%" stopColor="currentColor" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.95" />
        </linearGradient>
      </defs>
      {glow && (
        <path
          d={d}
          fill="none"
          stroke={color ?? 'currentColor'}
          strokeOpacity="0.22"
          strokeWidth={strokeWidth + 5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <path d={d} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      {showMarkers && start && end && (
        <>
          <circle cx={start.x} cy={start.y} r={strokeWidth + 1.1} fill="#0b1016" />
          <circle cx={start.x} cy={start.y} r={strokeWidth * 0.72} fill={color ?? '#d4ff3f'} />
          <circle cx={end.x} cy={end.y} r={strokeWidth + 1.1} fill="#0b1016" />
          <circle cx={end.x} cy={end.y} r={strokeWidth * 0.72} fill="#ff6b4a" />
        </>
      )}
    </svg>
  );
}
