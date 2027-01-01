import { useId } from 'react';
import { useI18n } from '../i18n';

interface GoalRingProps {
  value: number;
  goal: number;
  size?: number;
  stroke?: number;
}

export function GoalRing({ value, goal, size = 184, stroke = 12 }: GoalRingProps) {
  const { t } = useI18n();
  const gradientId = `goal-${useId().replace(/:/g, '')}`;
  const safeGoal = goal > 0 ? goal : 1;
  const rawPercent = (value / safeGoal) * 100;
  const clampedPercent = Math.min(1, Math.max(0, value / safeGoal));
  const radius = (size - stroke) / 2;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clampedPercent);
  const angle = -90 + clampedPercent * 360;
  const dotX = center + radius * Math.cos((angle * Math.PI) / 180);
  const dotY = center + radius * Math.sin((angle * Math.PI) / 180);
  const roundedPercent = Math.round(rawPercent);

  return (
    <div
      className="goal-ring"
      style={{ width: size, height: size }}
      role="img"
      aria-label={t('{value} kilomètres sur {goal} parcourus, {percent} % de l’objectif', {
        value: Math.round(value * 10) / 10,
        goal,
        percent: roundedPercent,
      })}
    >
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#D4FF3F" />
            <stop offset="55%" stopColor="#9DF06A" />
            <stop offset="100%" stopColor="#3DDBD9" />
          </linearGradient>
        </defs>
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.065)"
          strokeWidth={stroke}
        />
        {clampedPercent > 0 && (
          <>
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={`url(#${gradientId})`}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              transform={`rotate(-90 ${center} ${center})`}
              className="goal-ring__progress"
            />
            <circle cx={dotX} cy={dotY} r={stroke * 0.34} fill="#f8ffe0" stroke="#0c1118" strokeWidth="2.5" />
          </>
        )}
      </svg>
      <div className="goal-ring__center">
        <span className="goal-ring__value">
          {Math.round(rawPercent)}
          <small>%</small>
        </span>
        <span className="goal-ring__label">{t('de l’objectif')}</span>
      </div>
    </div>
  );
}
