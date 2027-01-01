import { useId, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts';
import { Footprints, Gauge, HeartPulse, Mountain, type LucideIcon } from 'lucide-react';
import { useI18n } from '../i18n';
import { tr } from '../i18n/core';
import type { StreamPoint } from '../types';
import { formatClock, formatKm, formatNumber, formatPace } from '../lib/format';

export type MetricKey = 'hr' | 'pace' | 'elev' | 'cadence';

interface MetricDef {
  key: MetricKey;
  label: string;
  toggleLabel: string;
  unit: string;
  color: string;
  icon: LucideIcon;
  description: string;
  formatValue: (value: number) => string;
  formatTick: (value: number) => string;
}

const METRICS: MetricDef[] = [
  {
    key: 'hr',
    label: 'Fréquence cardiaque',
    toggleLabel: 'FC',
    unit: 'bpm',
    color: '#ff7a55',
    icon: HeartPulse,
    description: 'Battements par minute tout au long de la sortie. La ligne pointillée indique la moyenne.',
    formatValue: (value) => `${formatNumber(Math.round(value))} bpm`,
    formatTick: (value) => formatNumber(Math.round(value)),
  },
  {
    key: 'pace',
    label: 'Allure',
    toggleLabel: 'Allure',
    unit: '/km',
    color: '#d4ff3f',
    icon: Gauge,
    description: 'Allure lissée sur quelques secondes. Plus la courbe monte, plus vous courez vite.',
    formatValue: (value) => `${formatPace(value)} /km`,
    formatTick: (value) => formatPace(value),
  },
  {
    key: 'elev',
    label: 'Altitude',
    toggleLabel: 'Altitude',
    unit: 'm',
    color: '#5aa9ff',
    icon: Mountain,
    description: 'Profil altimétrique du parcours. Les bosses font travailler le cardio et la foulée.',
    formatValue: (value) => `${formatNumber(Math.round(value))} m`,
    formatTick: (value) => formatNumber(Math.round(value)),
  },
  {
    key: 'cadence',
    label: 'Cadence',
    toggleLabel: 'Cadence',
    unit: 'pas/min',
    color: '#b592ff',
    icon: Footprints,
    description: 'Nombre de pas par minute. Une cadence régulière limite les impacts au sol.',
    formatValue: (value) => `${formatNumber(Math.round(value))} ${tr('pas/min')}`,
    formatTick: (value) => formatNumber(Math.round(value)),
  },
];

function metricFor(key: MetricKey): MetricDef {
  return METRICS.find((metric) => metric.key === key) ?? METRICS[0];
}

function smoothPositive(values: number[], radius: number): number[] {
  return values.map((value, index) => {
    let sum = 0;
    let count = 0;
    for (let offset = -radius; offset <= radius; offset += 1) {
      const sample = values[index + offset];
      if (Number.isFinite(sample) && sample > 0) {
        sum += sample;
        count += 1;
      }
    }
    return count > 0 ? sum / count : value;
  });
}

interface ChartDatum {
  x: number;
  t: number;
  value: number;
}

function useChartData(streams: StreamPoint[], metric: MetricKey) {
  return useMemo(() => {
    if (streams.length === 0) {
      return { data: [] as ChartDatum[], useDistance: true, maxX: 1, domain: [0, 1] as [number, number], average: null as number | null };
    }

    const useDistance = streams[streams.length - 1].dist > 0.05;
    const rawValues = streams.map((point) => {
      switch (metric) {
        case 'hr':
          return point.hr;
        case 'pace':
          return point.pace;
        case 'elev':
          return point.elev;
        case 'cadence':
        default:
          return point.cadence;
      }
    });

    const values = metric === 'pace' ? smoothPositive(rawValues, 2) : rawValues;
    const data: ChartDatum[] = streams.map((point, index) => ({
      x: useDistance ? Math.round(point.dist * 100) / 100 : Math.round((point.t / 60) * 100) / 100,
      t: point.t,
      value: Math.round(values[index] * 10) / 10,
    }));

    const positive = values.filter((value) => Number.isFinite(value) && value > 0);
    const usable = positive.length > 0 ? positive : [0];
    const min = Math.min(...usable);
    const max = Math.max(...usable);
    const span = Math.max(1, max - min);
    const pad = metric === 'pace' ? 8 : span * 0.12;
    const lower = Math.floor(min - pad);
    const upper = Math.ceil(max + pad);
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    const maxX = Math.max(0.1, data[data.length - 1]?.x ?? 0.1);

    return {
      data,
      useDistance,
      maxX,
      domain: [lower, upper] as [number, number],
      average,
    };
  }, [streams, metric]);
}

interface MetricTooltipProps extends Partial<TooltipContentProps<number, string>> {
  metric: MetricDef;
  useDistance: boolean;
}

function MetricTooltip({ active, payload, metric, useDistance }: MetricTooltipProps) {
  const { t } = useI18n();
  if (!active || !payload || payload.length === 0) return null;
  const datum = payload[0]?.payload as ChartDatum | undefined;
  if (!datum) return null;

  return (
    <div className="chart-tooltip chart-tooltip--compact">
      <div className="chart-tooltip__head">
        <span>{useDistance ? `${formatKm(datum.x, 2)} km` : `${formatNumber(Math.round(datum.x))} min`}</span>
        <span className="chart-tooltip__muted">{formatClock(datum.t)}</span>
      </div>
      <div className="chart-tooltip__row">
        <span className="chart-tooltip__dot" style={{ background: metric.color }} />
        <span>{t(metric.label)}</span>
        <strong>{metric.formatValue(datum.value)}</strong>
      </div>
    </div>
  );
}

interface MetricChartProps {
  streams: StreamPoint[];
  /** Fallback colour for the active metric when a caller wants to force one. */
  height?: number;
}

export function MetricChart({ streams, height = 288 }: MetricChartProps) {
  const { t } = useI18n();
  const [activeKey, setActiveKey] = useState<MetricKey>('hr');
  const gradientId = `metric-${useId().replace(/:/g, '')}`;
  const metric = metricFor(activeKey);
  const { data, useDistance, domain, average } = useChartData(streams, activeKey);

  // Facts are derived from the plotted values so they always match the curve.
  const stats = useMemo(() => {
    if (data.length === 0) return null;
    const valid = data
      .map((datum) => datum.value)
      .filter((value) => Number.isFinite(value) && (activeKey !== 'pace' || value > 0));
    if (valid.length === 0) return null;
    const min = Math.min(...valid);
    const max = Math.max(...valid);
    const avg = valid.reduce((sum, value) => sum + value, 0) / valid.length;
    return { min, max, avg };
  }, [data, activeKey]);

  if (streams.length < 2) {
    return (
      <div className="metric-chart metric-chart--empty">
        <div className="chart-empty">
          <span className="chart-empty__picto" aria-hidden="true">
            ♥
          </span>
          <p>{t('Pas de données détaillées pour cette sortie.')}</p>
          <span>
            {t(
              'La courbe FC, allure, altitude et cadence s’affiche quand Garmin fournit les échantillons détaillés de l’activité.',
            )}
          </span>
        </div>
      </div>
    );
  }

  const isPace = activeKey === 'pace';

  return (
    <div className="metric-chart">
      <div className="metric-chart__tabs" role="tablist" aria-label={t('Choisir la métrique à afficher')}>
        {METRICS.map((item) => {
          const Icon = item.icon;
          const active = item.key === activeKey;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              className={`metric-tab ${active ? 'is-active' : ''}`}
              style={{ ['--metric-color' as string]: item.color }}
              onClick={() => setActiveKey(item.key)}
            >
              <Icon size={15} aria-hidden="true" />
              <span>{t(item.toggleLabel)}</span>
            </button>
          );
        })}
      </div>

      <div className="metric-chart__headline">
        <p>{t(metric.description)}</p>
        <span className="metric-chart__unit">{t('Unité : {unit}', { unit: t(metric.unit) })}</span>
      </div>

      <div
        className="chart-wrap metric-chart__plot"
        style={{ height }}
        role="img"
        aria-label={t('Courbe de {metric} en fonction {axis}', {
          metric: t(metric.label).toLowerCase(),
          axis: useDistance ? t('de la distance') : t('du temps'),
        })}
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 12, right: 14, bottom: 6, left: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={metric.color} stopOpacity={0.34} />
                <stop offset="70%" stopColor={metric.color} stopOpacity={0.06} />
                <stop offset="100%" stopColor={metric.color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" strokeDasharray="3 6" />
            <XAxis
              type="number"
              dataKey="x"
              domain={[0, 'dataMax']}
              tickCount={6}
              tickLine={false}
              axisLine={false}
              tick={{ fill: '#7f8b9e', fontSize: 11, fontWeight: 600 }}
              tickFormatter={(value: number) =>
                useDistance
                  ? `${formatKm(value, value < 10 ? 1 : 0)} km`
                  : `${formatNumber(Math.round(value))} min`
              }
              dy={8}
              allowDecimals
            />
            <YAxis
              width={56}
              domain={domain}
              reversed={isPace}
              tickLine={false}
              axisLine={false}
              tick={{ fill: '#7f8b9e', fontSize: 11, fontWeight: 600 }}
              tickFormatter={(value: number) => metric.formatTick(value)}
              tickCount={5}
            />
            <Tooltip
              content={<MetricTooltip metric={metric} useDistance={useDistance} />}
              cursor={{ stroke: 'rgba(255,255,255,0.2)', strokeWidth: 1, strokeDasharray: '3 4' }}
              animationDuration={120}
            />
            {average != null && Number.isFinite(average) && (
              <ReferenceLine
                y={average}
                stroke="rgba(255,255,255,0.32)"
                strokeDasharray="5 6"
                ifOverflow="extendDomain"
                label={{
                  value: t('Moy. {value}', { value: metric.formatValue(average) }),
                  position: 'insideTopRight',
                  fill: '#aab4c3',
                  fontSize: 10,
                  fontWeight: 600,
                }}
              />
            )}
            <Area
              type="monotone"
              dataKey="value"
              stroke={metric.color}
              strokeWidth={2.4}
              fill={`url(#${gradientId})`}
              dot={false}
              activeDot={{ r: 4.5, fill: metric.color, stroke: '#0c1118', strokeWidth: 2 }}
              isAnimationActive
              animationDuration={650}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {stats && (
        <dl className="metric-chart__facts">
          <div>
            <dt>{t('Moyenne')}</dt>
            <dd style={{ color: metric.color }}>{metric.formatValue(stats.avg)}</dd>
          </div>
          <div>
            <dt>{t(isPace ? 'Allure la plus rapide' : 'Valeur basse')}</dt>
            <dd>{metric.formatValue(stats.min)}</dd>
          </div>
          <div>
            <dt>{t(isPace ? 'Allure la plus lente' : 'Valeur haute')}</dt>
            <dd>{metric.formatValue(stats.max)}</dd>
          </div>
        </dl>
      )}
    </div>
  );
}
