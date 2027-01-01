import { useId } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type BarRectangleItem,
  type TooltipContentProps,
  type XAxisTickContentProps,
} from 'recharts';
import type { WeekSummary } from '../types';
import type { TranslationVars } from '../i18n/core';
import { useI18n } from '../i18n';
import { formatClock, formatDurationCompact, formatKm, formatPace } from '../lib/format';
import { RUN_TYPES } from '../lib/runMeta';
import type { HrZoneSlice, PeriodBar, WeeklyBar } from '../lib/stats';


interface Vo2MaxEvolutionDatum {
  date: string;
  vo2max: number;
  activityId: string;
}

interface Vo2MaxEvolutionChartProps {
  data: Vo2MaxEvolutionDatum[];
  height?: number;
}


// ── Weekly distance bars (dashboard hero) ─────────────────────────────────

function WeeklyBarsTooltip({ active, payload }: Partial<TooltipContentProps<number, string>>) {
  const { t } = useI18n();
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0]?.payload as WeeklyBar | undefined;
  if (!entry) return null;

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip__head">
        <span>{entry.dayLong}</span>
        <span className="chart-tooltip__muted">{entry.dateLabel}</span>
      </div>
      {entry.km > 0 ? (
        <div className="chart-tooltip__row">
          <span className="chart-tooltip__dot" style={{ background: '#d4ff3f' }} />
          <span>{t('Parcouru')}</span>
          <strong>{t('{km} km', { km: formatKm(entry.km) })}</strong>
        </div>
      ) : null}
      {entry.plannedKm > 0 && entry.plannedType ? (
        <div className="chart-tooltip__row">
          <span className="chart-tooltip__dot" style={{ background: RUN_TYPES[entry.plannedType].color }} />
          <span>{t('Prévu · {type}', { type: t(RUN_TYPES[entry.plannedType].label) })}</span>
          <strong>{t('{km} km', { km: formatKm(entry.plannedKm) })}</strong>
        </div>
      ) : null}
      {entry.km === 0 && entry.plannedKm === 0 ? (
        <div className="chart-tooltip__row chart-tooltip__muted">
          <span>{entry.isFuture ? t('Pas de séance prévue') : t('Jour de repos')}</span>
        </div>
      ) : null}
    </div>
  );
}

interface WeeklyBarsChartProps {
  data: WeeklyBar[];
  height?: number;
}

export function WeeklyBarsChart({ data, height = 200 }: WeeklyBarsChartProps) {
  const { t } = useI18n();
  const uid = useId().replace(/:/g, '');
  const maxValue = Math.max(...data.map((entry) => entry.km + entry.plannedKm), 1);
  const yMax = Math.max(12, Math.ceil((maxValue * 1.22) / 4) * 4);

  return (
    <div
      className="chart-wrap"
      style={{ height }}
      role="img"
      aria-label={t('Distance parcourue chaque jour de la semaine sélectionnée')}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 2, bottom: 0, left: 2 }} barCategoryGap="24%">
          <defs>
            <linearGradient id={`bars-lime-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E4FF74" />
              <stop offset="100%" stopColor="#A6D92C" />
            </linearGradient>
            <linearGradient id={`bars-today-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F1FFB4" />
              <stop offset="55%" stopColor="#D4FF3F" />
              <stop offset="100%" stopColor="#8FD6C9" />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.055)" strokeDasharray="2 6" />
          <XAxis
            dataKey="day"
            tickLine={false}
            axisLine={false}
            interval={0}
            height={48}
            tick={(props: XAxisTickContentProps) => {
              const entry = data[props.index ?? 0];
              if (!entry) return <g />;
              return (
                <g transform={`translate(${Number(props.x) || 0},${Number(props.y) || 0})`}>
                  <text
                    x={0}
                    y={18}
                    textAnchor="middle"
                    fill={entry.isToday ? '#d4ff3f' : '#93a0b4'}
                    fontSize={11}
                    fontWeight={700}
                    letterSpacing="0.12em"
                  >
                    {entry.day.toUpperCase()}
                  </text>
                  <text
                    x={0}
                    y={34}
                    textAnchor="middle"
                    fill={entry.isToday ? '#f4f7f2' : '#5d6879'}
                    fontSize={11}
                    fontWeight={entry.isToday ? 700 : 500}
                  >
                    {entry.date.getDate()}
                  </text>
                </g>
              );
            }}
          />
          <YAxis hide domain={[0, yMax]} />
          <Tooltip
            content={<WeeklyBarsTooltip />}
            cursor={{ fill: 'rgba(255,255,255,0.04)', radius: 8 }}
            animationDuration={150}
          />
          <Bar dataKey="km" stackId="week" radius={[8, 8, 8, 8]} maxBarSize={40} animationDuration={700}>
            {data.map((entry) => (
              <Cell
                key={`km-${entry.dayIndex}`}
                fill={
                  entry.km <= 0
                    ? 'transparent'
                    : entry.isToday
                      ? `url(#bars-today-${uid})`
                      : `url(#bars-lime-${uid})`
                }
              />
            ))}
          </Bar>
          <Bar
            dataKey="plannedKm"
            stackId="week"
            fill="rgba(212,255,63,0.07)"
            stroke="rgba(212,255,63,0.38)"
            strokeWidth={1.4}
            strokeDasharray="4 5"
            radius={[8, 8, 8, 8]}
            maxBarSize={40}
            animationDuration={700}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── 8-week training trend ────────────────────────────────────────────────

interface TrendDatum {
  weekKey: string;
  weekNumber: number;
  range: string;
  distanceKm: number;
  avgHr: number | null;
  runCount: number;
  load: number;
  durationSec: number;
  selected: boolean;
}

function TrendTooltip({ active, payload }: Partial<TooltipContentProps<number, string>>) {
  const { t } = useI18n();
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0]?.payload as TrendDatum | undefined;
  if (!entry) return null;

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip__head">
        <span>{t('Semaine {number}', { number: entry.weekNumber })}</span>
        <span className="chart-tooltip__muted">{entry.range}</span>
      </div>
      <div className="chart-tooltip__row">
        <span className="chart-tooltip__dot" style={{ background: '#d4ff3f' }} />
        <span>{t('Distance')}</span>
        <strong>{t('{km} km', { km: formatKm(entry.distanceKm) })}</strong>
      </div>
      <div className="chart-tooltip__row">
        <span className="chart-tooltip__dot" style={{ background: '#ff7a55' }} />
        <span>{t('FC moyenne')}</span>
        <strong>{entry.avgHr != null ? `${entry.avgHr} bpm` : '—'}</strong>
      </div>
      <div className="chart-tooltip__row">
        <span className="chart-tooltip__dot" style={{ background: 'rgba(255,255,255,0.25)' }} />
        <span>{t('{count} sortie|{count} sorties', { count: entry.runCount })}</span>
        <strong>{formatDurationCompact(entry.durationSec)}</strong>
      </div>
      <div className="chart-tooltip__foot">{t('Cliquez pour afficher cette semaine')}</div>
    </div>
  );
}

interface TrainingTrendChartProps {
  weeks: WeekSummary[];
  selectedWeekKey: string;
  goalKm: number;
  onSelectWeek: (weekStart: Date) => void;
  height?: number;
}

export function TrainingTrendChart({
  weeks,
  selectedWeekKey,
  goalKm,
  onSelectWeek,
  height = 292,
}: TrainingTrendChartProps) {
  const { t } = useI18n();
  const uid = useId().replace(/:/g, '');
  const data: TrendDatum[] = weeks.map((week) => ({
    weekKey: week.weekKey,
    weekNumber: week.weekNumber,
    range: week.startLabel,
    distanceKm: week.distanceKm,
    avgHr: week.avgHr,
    runCount: week.runCount,
    load: week.load,
    durationSec: week.durationSec,
    selected: week.weekKey === selectedWeekKey,
  }));

  const maxDistance = Math.max(...data.map((item) => item.distanceKm), goalKm, 20);
  const distanceStep = maxDistance > 60 ? 20 : maxDistance > 30 ? 10 : 5;
  const distanceTop = Math.ceil((maxDistance * 1.16) / distanceStep) * distanceStep;
  const distanceTicks = [0, distanceTop / 2, distanceTop];

  const hrValues = data.map((item) => item.avgHr).filter((value): value is number => value != null);
  const hrMin = hrValues.length > 0 ? Math.floor((Math.min(...hrValues) - 10) / 10) * 10 : 120;
  const hrMax = hrValues.length > 0 ? Math.ceil((Math.max(...hrValues) + 10) / 10) * 10 : 170;
  const hrTicks = [hrMin, Math.round((hrMin + hrMax) / 2 / 5) * 5, hrMax];

  const handleBarClick = (entry: BarRectangleItem) => {
    const weekKey = entry?.payload?.weekKey as string | undefined;
    if (!weekKey) return;
    const target = weeks.find((week) => week.weekKey === weekKey);
    if (target) onSelectWeek(target.weekStart);
  };

  return (
    <div
      className="chart-wrap chart-wrap--trend"
      style={{ height }}
      role="img"
      aria-label={t('Évolution de la distance hebdomadaire et de la fréquence cardiaque moyenne sur huit semaines')}
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 22, right: 2, bottom: 2, left: -10 }}>
          <defs>
            <linearGradient id={`trend-selected-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E9FF8A" />
              <stop offset="100%" stopColor="#B3DF36" />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.055)" strokeDasharray="3 6" />
          <XAxis
            dataKey="weekNumber"
            tickFormatter={(value: number) => t('S{week}', { week: value })}
            tick={{ fill: '#7f8b9e', fontSize: 11, fontWeight: 600 }}
            tickLine={false}
            axisLine={false}
            dy={10}
            interval={0}
          />
          <YAxis
            yAxisId="distance"
            width={40}
            domain={[0, distanceTop]}
            ticks={distanceTicks}
            tick={{ fill: '#7f8b9e', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => `${value}`}
          />
          <YAxis
            yAxisId="hr"
            orientation="right"
            width={40}
            domain={[hrMin, hrMax]}
            ticks={hrTicks}
            tick={{ fill: '#7f8b9e', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            content={<TrendTooltip />}
            cursor={{ fill: 'rgba(255,255,255,0.04)', radius: 8 }}
            animationDuration={150}
          />
          <ReferenceLine
            yAxisId="distance"
            y={goalKm}
            stroke="rgba(255,255,255,0.24)"
            strokeDasharray="4 6"
            label={{
              value: t('Objectif {km} km', { km: goalKm }),
              position: 'insideTopLeft',
              fill: '#93a0b4',
              fontSize: 10,
              offset: 8,
            }}
          />
          <Bar
            yAxisId="distance"
            dataKey="distanceKm"
            radius={[8, 8, 8, 8]}
            maxBarSize={32}
            onClick={handleBarClick}
            activeBar={{ fill: 'rgba(212,255,63,0.7)' }}
            animationDuration={700}
          >
            {data.map((entry) => (
              <Cell
                key={entry.weekKey}
                fill={entry.selected ? `url(#trend-selected-${uid})` : 'rgba(212,255,63,0.3)'}
                cursor="pointer"
              />
            ))}
          </Bar>
          <Line
            yAxisId="hr"
            type="monotone"
            dataKey="avgHr"
            stroke="#ff7a55"
            strokeWidth={2.4}
            dot={{ r: 3.4, fill: '#0d1219', stroke: '#ff7a55', strokeWidth: 2 }}
            activeDot={{ r: 5, fill: '#ff7a55', stroke: '#0d1219', strokeWidth: 2 }}
            connectNulls
            animationDuration={700}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── Heart-rate zones donut ───────────────────────────────────────────────

function ZoneTooltip({ active, payload }: Partial<TooltipContentProps<number, string>>) {
  const { t } = useI18n();
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0]?.payload as HrZoneSlice | undefined;
  if (!entry) return null;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip__head">
        <span>
          {entry.short} · {entry.label}
        </span>
      </div>
      <div className="chart-tooltip__row">
        <span className="chart-tooltip__dot" style={{ background: entry.color }} />
        <span>{t('Temps')}</span>
        <strong>{formatClock(entry.seconds)}</strong>
      </div>
      <div className="chart-tooltip__row">
        <span className="chart-tooltip__dot" style={{ background: 'rgba(255,255,255,0.2)' }} />
        <span>{t('Part du temps')}</span>
        <strong>{t('{percent} %', { percent: Math.round(entry.percent) })}</strong>
      </div>
    </div>
  );
}

interface HrZonesDonutProps {
  zones: HrZoneSlice[];
}

export function HrZonesDonut({ zones }: HrZonesDonutProps) {
  const { t } = useI18n();
  const activeZones = zones.filter((zone) => zone.seconds > 0);
  const totalSeconds = zones.reduce((sum, zone) => sum + zone.seconds, 0);

  if (totalSeconds === 0 || activeZones.length === 0) {
    return (
      <div className="chart-empty">
        <span className="chart-empty__picto" aria-hidden="true">
          ♥
        </span>
        <p>{t('Aucune donnée cardiaque sur cette semaine.')}</p>
        <span>{t('Les zones apparaîtront dès qu’une sortie aura été enregistrée.')}</span>
      </div>
    );
  }

  return (
    <div className="zones-layout">
      <div className="zones-donut">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip content={<ZoneTooltip />} animationDuration={150} />
            <Pie
              data={activeZones}
              dataKey="seconds"
              nameKey="label"
              innerRadius="69%"
              outerRadius="95%"
              paddingAngle={3}
              cornerRadius={5}
              startAngle={90}
              endAngle={-270}
              stroke="none"
              animationDuration={750}
            >
              {activeZones.map((zone) => (
                <Cell key={zone.zone} fill={zone.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="zones-donut__center" aria-hidden="true">
          <strong>{formatDurationCompact(totalSeconds)}</strong>
          <span>{t('en zone')}</span>
        </div>
      </div>

      <ul className="zones-legend" aria-label={t('Répartition du temps par zone cardiaque')}>
        {zones.map((zone) => (
          <li key={zone.zone} className={zone.seconds <= 0 ? 'is-muted' : ''}>
            <span className="zones-legend__dot" style={{ background: zone.color }} aria-hidden="true" />
            <span className="zones-legend__name">
              <strong>{zone.label}</strong>
              <small>
                {t('{short} · {percent} %', { short: zone.short, percent: Math.round(zone.percent) })}
              </small>
            </span>
            <span className="zones-legend__time">
              {zone.seconds > 0 ? formatDurationCompact(zone.seconds) : '—'}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Small helper shared with the detail page's summary sentences. */
export function describePace(paceSec: number | null): string {
  return paceSec != null ? `${formatPace(paceSec)} /km` : '—';
}

// ── Month / year period bars ─────────────────────────────────────────────

function PeriodBarsTooltip({ active, payload }: Partial<TooltipContentProps<number, string>>) {
  const { t } = useI18n();
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0]?.payload as PeriodBar | undefined;
  if (!entry) return null;

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip__head">
        <span>{entry.tooltipTitle}</span>
        <span className="chart-tooltip__muted">{entry.tooltipSub}</span>
      </div>
      {entry.km > 0 ? (
        <>
          <div className="chart-tooltip__row">
            <span className="chart-tooltip__dot" style={{ background: '#d4ff3f' }} />
            <span>{t('Parcouru')}</span>
            <strong>{t('{km} km', { km: formatKm(entry.km) })}</strong>
          </div>
          <div className="chart-tooltip__row">
            <span className="chart-tooltip__dot" style={{ background: 'rgba(255,255,255,0.25)' }} />
            <span>{t('{count} sortie|{count} sorties', { count: entry.runCount })}</span>
            <strong>{formatDurationCompact(entry.durationSec)}</strong>
          </div>
        </>
      ) : entry.plannedKm > 0 && entry.plannedType ? (
        <div className="chart-tooltip__row">
          <span className="chart-tooltip__dot" style={{ background: RUN_TYPES[entry.plannedType].color }} />
          <span>{t('Prévu · {type}', { type: t(RUN_TYPES[entry.plannedType].label) })}</span>
          <strong>{t('{km} km', { km: formatKm(entry.plannedKm) })}</strong>
        </div>
      ) : (
        <div className="chart-tooltip__row chart-tooltip__muted">
          <span>{entry.isFuture ? t('Pas de séance prévue') : t('Repos')}</span>
        </div>
      )}
    </div>
  );
}

interface PeriodBarsChartProps {
  data: PeriodBar[];
  height?: number;
  ariaLabel?: string;
}

export function PeriodBarsChart({
  data,
  height = 196,
  ariaLabel,
}: PeriodBarsChartProps) {
  const { t } = useI18n();
  const uid = useId().replace(/:/g, '');
  const maxValue = Math.max(...data.map((entry) => entry.km + entry.plannedKm), 1);
  const dense = data.length > 14;
  const tickEvery = data.length > 24 ? 5 : data.length > 14 ? 2 : 1;
  const yMax = Math.max(dense ? 8 : 12, Math.ceil((maxValue * 1.2) / (dense ? 2 : 4)) * (dense ? 2 : 4));

  return (
    <div
      className="chart-wrap"
      style={{ height }}
      role="img"
      aria-label={ariaLabel ?? t('Distance parcourue par période')}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 2, bottom: 0, left: 2 }}
          barCategoryGap={dense ? '18%' : '24%'}
        >
          <defs>
            <linearGradient id={`pbars-lime-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E4FF74" />
              <stop offset="100%" stopColor="#A6D92C" />
            </linearGradient>
            <linearGradient id={`pbars-current-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F1FFB4" />
              <stop offset="55%" stopColor="#D4FF3F" />
              <stop offset="100%" stopColor="#8FD6C9" />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.055)" strokeDasharray="2 6" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            interval={0}
            height={dense ? 22 : 26}
            tick={(props: XAxisTickContentProps) => {
              const index = props.index ?? 0;
              const entry = data[index];
              if (!entry) return <g />;
              const show =
                !dense ||
                index === 0 ||
                index === data.length - 1 ||
                (index + 1) % tickEvery === 0 ||
                entry.isCurrent;
              if (!show) return <g />;
              return (
                <text
                  x={Number(props.x) || 0}
                  y={Number(props.y) || 0}
                  dy={dense ? 14 : 16}
                  textAnchor="middle"
                  fill={entry.isCurrent ? '#d4ff3f' : '#7c889a'}
                  fontSize={dense ? 10 : 11}
                  fontWeight={entry.isCurrent ? 700 : 600}
                  letterSpacing={dense ? '0.04em' : '0.08em'}
                >
                  {entry.label.toUpperCase()}
                </text>
              );
            }}
          />
          <YAxis hide domain={[0, yMax]} />
          <Tooltip
            content={<PeriodBarsTooltip />}
            cursor={{ fill: 'rgba(255,255,255,0.04)', radius: 6 }}
            animationDuration={150}
          />
          <Bar dataKey="km" stackId="period" radius={dense ? [4, 4, 4, 4] : [8, 8, 8, 8]} maxBarSize={dense ? 18 : 36} animationDuration={650}>
            {data.map((entry) => (
              <Cell
                key={`pkm-${entry.key}`}
                fill={
                  entry.km <= 0
                    ? 'transparent'
                    : entry.isCurrent
                      ? `url(#pbars-current-${uid})`
                      : `url(#pbars-lime-${uid})`
                }
              />
            ))}
          </Bar>
          <Bar
            dataKey="plannedKm"
            stackId="period"
            fill="rgba(212,255,63,0.07)"
            stroke="rgba(212,255,63,0.38)"
            strokeWidth={1.4}
            strokeDasharray="4 5"
            radius={dense ? [4, 4, 4, 4] : [8, 8, 8, 8]}
            maxBarSize={dense ? 18 : 36}
            animationDuration={650}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}



// ── VO2 max evolution chart ─────────────────────────────────────────────────

interface Vo2MaxTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: Vo2MaxEvolutionDatum }>;
  label?: string | number;
}

function Vo2MaxTooltip({ active, payload, label }: Vo2MaxTooltipProps) {
  const { t } = useI18n();
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload as Vo2MaxEvolutionDatum | undefined;
  if (!item) return null;

  const vo2maxValue = Number(item.vo2max) || 0;
  const labelStr = typeof label === 'string' ? label : String(label ?? '');

  const date = new Date(labelStr);
  const locale = (typeof t === 'function' && 'locale' in t) ? (t as any).locale : 'fr-FR';
  const formattedDate = date.toLocaleDateString(locale, { month: 'short', day: 'numeric' });

  return (
    <div className="chart-tooltip chart-tooltip--compact">
      <div className="chart-tooltip__head">
        <span>{formattedDate}</span>
      </div>
      <div className="chart-tooltip__row">
        <span className="chart-tooltip__dot" style={{ background: 'var(--coral)' }} />
        <span>{t('VO2 max')}</span>
        <strong>{vo2maxValue} {t('ml/kg/min')}</strong>
      </div>
    </div>
  );
}

export function Vo2MaxEvolutionChart({ data, height = 200 }: Vo2MaxEvolutionChartProps) {
  const { t } = useI18n();
  const uid = useId().replace(/:/g, '');

  const filteredData = data
    .filter((item) => item.vo2max != null && item.vo2max > 0)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  if (filteredData.length < 2) {
    return (
      <div
        className="chart-wrap"
        style={{ height }}
        role="img"
        aria-label={t('Évolution du VO2 max au fil du temps')}
      >
        <div className="chart-empty">
          <span className="chart-empty__picto" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
              <path d="M12 6v6l4 2" />
            </svg>
          </span>
          <p>{t('Pas assez de données VO2 max pour afficher une évolution')}</p>
        </div>
      </div>
    );
  }

  // Transform data to use numeric x for AreaChart (like MetricChart)
  const chartData = filteredData.map((item, index) => ({
    x: index,
    date: item.date,
    vo2max: item.vo2max,
  }));

  const vo2maxValues = filteredData.map((item) => item.vo2max);
  const minVo2Max = Math.max(30, Math.floor((Math.min(...vo2maxValues) - 2) / 5) * 5);
  const maxVo2Max = Math.ceil((Math.max(...vo2maxValues) + 2) / 5) * 5;

  const formatDate = (index: number) => {
    const item = filteredData[index];
    if (!item) return '';
    const date = new Date(item.date);
    const locale = (typeof t === 'function' && 'locale' in t) ? (t as any).locale : 'fr-FR';
    return date.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
  };

  // Compute average VO2 max for reference line
  const avgVo2Max = Math.round(vo2maxValues.reduce((a, b) => a + b, 0) / vo2maxValues.length);
  const latestVo2Max = vo2maxValues[vo2maxValues.length - 1];
  const firstVo2Max = vo2maxValues[0];
  const vo2MaxTrend = latestVo2Max - firstVo2Max;

  const stats = {
    min: Math.min(...vo2maxValues),
    max: Math.max(...vo2maxValues),
    avg: avgVo2Max,
  };

  return (
    <div className="chart-wrap" style={{ height }} role="img" aria-label={t('Évolution du VO2 max au fil du temps')}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 12, right: 14, bottom: 6, left: 0 }}>
          <defs>
            <linearGradient id={`vo2max-area-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--coral)" stopOpacity={0.34} />
              <stop offset="70%" stopColor="var(--coral)" stopOpacity={0.06} />
              <stop offset="100%" stopColor="var(--coral)" stopOpacity={0} />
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
            tick={{ fill: 'var(--muted)', fontSize: 11, fontWeight: 600 }}
            tickFormatter={formatDate}
            dy={8}
            allowDecimals
          />
          <YAxis
            width={56}
            domain={[minVo2Max, maxVo2Max]}
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--muted)', fontSize: 11, fontWeight: 600 }}
            tickFormatter={(value) => t('{value}', { value: Math.round(value) })}
            tickCount={5}
          />
          <Tooltip
            content={<Vo2MaxTooltip />}
            cursor={{ stroke: 'rgba(255,255,255,0.2)', strokeWidth: 1, strokeDasharray: '3 4' }}
            animationDuration={120}
          />
          {Number.isFinite(avgVo2Max) && (
            <ReferenceLine
              y={avgVo2Max}
              stroke="rgba(255,255,255,0.32)"
              strokeDasharray="5 6"
              label={{
                value: t('Moy. {value}', { value: avgVo2Max }),
                position: 'insideTopRight',
                fill: '#aab4c3',
                fontSize: 10,
                fontWeight: 600,
              }}
            />
          )}
          <Area
            type="monotone"
            dataKey="vo2max"
            stroke="var(--coral)"
            strokeWidth={2.4}
            fill={`url(#vo2max-area-${uid})`}
            dot={false}
            activeDot={{ r: 4.5, fill: 'var(--coral)', stroke: '#0c1118', strokeWidth: 2 }}
            isAnimationActive
            animationDuration={650}
          />
        </AreaChart>
      </ResponsiveContainer>
      {/* Stats row like MetricChart */}
      <dl className="metric-chart__facts" style={{ marginTop: 16 }}>
        <div>
          <dt>{t('Moyenne')}</dt>
          <dd style={{ color: 'var(--coral)' }}>{stats.avg} {t('ml/kg/min')}</dd>
        </div>
        <div>
          <dt>{t('Valeur basse')}</dt>
          <dd>{stats.min} {t('ml/kg/min')}</dd>
        </div>
        <div>
          <dt>{t('Valeur haute')}</dt>
          <dd>{stats.max} {t('ml/kg/min')}</dd>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: vo2MaxTrend >= 0 ? 'var(--good)' : 'var(--bad)' }}>
          <dt style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {vo2MaxTrend >= 0 ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><polyline points="18 15 12 9 6 15" /></svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
            )}
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: 14 }}>
              {vo2MaxTrend >= 0 ? '+' : ''}{vo2MaxTrend} {t('ml/kg/min')}
            </strong>
          </dt>
          <dd style={{ color: 'var(--muted)', fontWeight: 400 }}>{t('depuis le début')}</dd>
        </div>
      </dl>
    </div>
  );
}
