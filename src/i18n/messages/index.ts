import type { Lang } from '../core';
import shared from './shared';
import shell from './shell';
import dashboard from './dashboard';
import activity from './activity';
import calendar from './calendar';
import records from './records';
import settings from './settings';

export interface MessageBundle {
  en: Record<string, string>;
  es: Record<string, string>;
}

const bundles: MessageBundle[] = [
  shared,
  shell,
  dashboard,
  activity,
  calendar,
  records,
  settings,
];

const merged: Record<Exclude<Lang, 'fr'>, Record<string, string>> = { en: {}, es: {} };
for (const bundle of bundles) {
  Object.assign(merged.en, bundle.en);
  Object.assign(merged.es, bundle.es);
}

export default merged;
