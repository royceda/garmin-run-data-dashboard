import { useId } from 'react';

interface SparklineProps {
  values: number[];
  color?: string;
  width?: number;
  height?: number;
  className?: string;
  showArea?: boolean;
}

function buildLinePath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M${points[0].x} ${points[0].y} L${points[0].x + 0.01} ${points[0].y}`;
  let path = `M${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const cur = points[i];
    const midX = (prev.x + cur.x) / 2;
    path += ` C${midX.toFixed(2)} ${prev.y.toFixed(2)}, ${midX.toFixed(2)} ${cur.y.toFixed(2)}, ${cur.x.toFixed(2)} ${cur.y.toFixed(2)}`;
  }
  return path;
}

export function Sparkline({
  values,
  color = '#d4ff3f',
  width = 104,
  height = 38,
  className,
  showArea = true,
}: SparklineProps) {
  const gradientId = `spark-${useId().replace(/:/g, '')}`;
  const clean = values.filter((value) => Number.isFinite(value));
  if (clean.length === 0) return null;

  const padding = 4;
  const min = Math.min(...clean);
  const max = Math.max(...clean);
  const range = max - min || 1;
  const points = clean.map((value, index) => ({
    x: padding + (clean.length === 1 ? 0 : (index / (clean.length - 1)) * (width - padding * 2)),
    y: padding + (1 - (value - min) / range) * (height - padding * 2),
  }));

  const linePath = buildLinePath(points);
  const areaPath = `${linePath} L${points[points.length - 1].x.toFixed(2)} ${height} L${points[0].x.toFixed(2)} ${height} Z`;
  const last = points[points.length - 1];

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {showArea && <path d={areaPath} fill={`url(#${gradientId})`} />}
      <path d={linePath} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last.x} cy={last.y} r="2.8" fill="#0c1118" stroke={color} strokeWidth="2" />
    </svg>
  );
}
