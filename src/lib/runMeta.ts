import { Activity, Gauge, HeartPulse, Mountain, Route, Zap, type LucideIcon } from 'lucide-react';
import type { HrZone, RunType } from '../types';
import { tr } from '../i18n/core';

export interface RunTypeMeta {
  label: string;
  description: string;
  color: string;
  soft: string;
  icon: LucideIcon;
}

export const RUN_TYPES: Record<RunType, RunTypeMeta> = {
  endurance: {
    label: 'Endurance',
    description: 'Allure facile, construction du socle aérobie.',
    color: '#d4ff3f',
    soft: 'rgba(212, 255, 63, 0.13)',
    icon: Activity,
  },
  fractionne: {
    label: 'Fractionné',
    description: 'Répétitions rapides pour développer la vitesse.',
    color: '#ff8450',
    soft: 'rgba(255, 132, 80, 0.14)',
    icon: Zap,
  },
  tempo: {
    label: 'Tempo',
    description: 'Effort soutenu au seuil lactique.',
    color: '#5aa9ff',
    soft: 'rgba(90, 169, 255, 0.14)',
    icon: Gauge,
  },
  recup: {
    label: 'Récupération',
    description: 'Footing très souple pour récupérer.',
    color: '#3ddbd9',
    soft: 'rgba(61, 219, 217, 0.13)',
    icon: HeartPulse,
  },
  long: {
    label: 'Sortie longue',
    description: 'Le rendez-vous endurance de la semaine.',
    color: '#b592ff',
    soft: 'rgba(181, 146, 255, 0.14)',
    icon: Route,
  },
  trail: {
    label: 'Trail',
    description: 'Du dénivelé, des sentiers et de l’aventure.',
    color: '#f6c453',
    soft: 'rgba(246, 196, 83, 0.14)',
    icon: Mountain,
  },
};

export const RUN_TYPE_ORDER: RunType[] = [
  'endurance',
  'fractionne',
  'tempo',
  'recup',
  'long',
  'trail',
];

export interface HrZoneMeta {
  zone: 1 | 2 | 3 | 4 | 5;
  short: string;
  label: string;
  description: string;
  color: string;
}

export const HR_ZONES: HrZoneMeta[] = [
  { zone: 1, short: 'Z1', label: 'Récupération', description: '50–60 % FC max', color: '#5ac8fa' },
  { zone: 2, short: 'Z2', label: 'Endurance', description: '60–70 % FC max', color: '#3ddbd9' },
  { zone: 3, short: 'Z3', label: 'Aérobie', description: '70–80 % FC max', color: '#d4ff3f' },
  { zone: 4, short: 'Z4', label: 'Seuil', description: '80–90 % FC max', color: '#ffb84d' },
  { zone: 5, short: 'Z5', label: 'VO2 max', description: '90–100 % FC max', color: '#ff6b4a' },
];

export const DEFAULT_MAX_HR = 190;

/** Inclusive lower bounds for zones 1..5 as a share of max HR. */
const ZONE_FLOORS = [0.5, 0.6, 0.7, 0.8, 0.9];

export function zoneForHeartRate(hr: number, maxHr = DEFAULT_MAX_HR): 1 | 2 | 3 | 4 | 5 {
  const ratio = hr / maxHr;
  if (ratio >= ZONE_FLOORS[4]) return 5;
  if (ratio >= ZONE_FLOORS[3]) return 4;
  if (ratio >= ZONE_FLOORS[2]) return 3;
  if (ratio >= ZONE_FLOORS[1]) return 2;
  return 1;
}

export function emptyHrZones(): HrZone[] {
  return HR_ZONES.map((meta) => ({ zone: meta.zone, label: tr(meta.label), seconds: 0 }));
}

export function zoneMeta(zone: number): HrZoneMeta {
  return HR_ZONES.find((item) => item.zone === zone) ?? HR_ZONES[0];
}

export const MAX_WEEKLY_GOAL = 120;
export const MIN_WEEKLY_GOAL = 10;
