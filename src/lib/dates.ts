import {
  addDays,
  addMonths,
  addYears,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  getDaysInMonth,
  getISOWeek,
  isSameDay,
  isSameMonth,
  isSameYear,
  isValid,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
  subDays,
} from 'date-fns';
import { enUS, es, fr, type Locale } from 'date-fns/locale';
import { tr } from '../i18n/core';

export type DateLocaleCode = 'fr' | 'en' | 'es';

const DATE_LOCALES: Record<DateLocaleCode, Locale> = { fr, en: enUS, es };
let currentLocale: DateLocaleCode = 'fr';

/** Locale used by every date helper. Defaults to French. */
export function setDateLocale(locale: DateLocaleCode): void {
  currentLocale = locale;
}

export function getDateLocale(): DateLocaleCode {
  return currentLocale;
}

function loc(): Locale {
  return DATE_LOCALES[currentLocale];
}

const DAY_LABELS_BY_LANG: Record<DateLocaleCode, readonly string[]> = {
  fr: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  es: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
};

const DAY_LETTERS_BY_LANG: Record<DateLocaleCode, readonly string[]> = {
  fr: ['L', 'M', 'M', 'J', 'V', 'S', 'D'],
  en: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
  es: ['L', 'M', 'X', 'J', 'V', 'S', 'D'],
};

const DAY_LABELS_LONG_BY_LANG: Record<DateLocaleCode, readonly string[]> = {
  fr: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'],
  en: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  es: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'],
};

/** Short weekday labels starting on Monday, in the active language. */
export function dayLabels(): readonly string[] {
  return DAY_LABELS_BY_LANG[currentLocale];
}

/** Single-letter weekday initials starting on Monday, in the active language. */
export function dayLetters(): readonly string[] {
  return DAY_LETTERS_BY_LANG[currentLocale];
}

/** Long weekday names starting on Monday, in the active language. */
export function dayLabelsLong(): readonly string[] {
  return DAY_LABELS_LONG_BY_LANG[currentLocale];
}

/** Backwards-compatible French weekday labels (always Monday-first French). */
export const DAY_LABELS = DAY_LABELS_BY_LANG.fr;
export const DAY_LETTERS = DAY_LETTERS_BY_LANG.fr;
export const DAY_LABELS_LONG = DAY_LABELS_LONG_BY_LANG.fr;

export function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/** Parse a local ISO date string (yyyy-MM-dd or yyyy-MM-ddTHH:mm:ss) without timezone surprises. */
export function parseDate(value: string): Date {
  const parsed = parseISO(value);
  return isValid(parsed) ? parsed : new Date();
}

export function toISODate(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function toLocalISO(date: Date): string {
  return format(date, "yyyy-MM-dd'T'HH:mm:ss");
}

export function getWeekStart(date: Date = new Date()): Date {
  return startOfWeek(date, { weekStartsOn: 1 });
}

export function getISODateWeekStart(isoDate: string): Date {
  return getWeekStart(parseDate(isoDate));
}

/** 0 = Monday … 6 = Sunday */
export function getMondayIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}

export function formatWeekRange(weekStart: Date): string {
  const end = addDays(weekStart, 6);
  const sameMonth = weekStart.getMonth() === end.getMonth();
  const sameYear = weekStart.getFullYear() === end.getFullYear();
  const locale = loc();

  if (sameMonth) {
    return `${format(weekStart, 'd', { locale })} – ${format(end, 'd MMM', { locale })}`;
  }
  if (sameYear) {
    return `${format(weekStart, 'd MMM', { locale })} – ${format(end, 'd MMM', { locale })}`;
  }
  return `${format(weekStart, 'd MMM yyyy', { locale })} – ${format(end, 'd MMM yyyy', { locale })}`;
}

export function formatDayMonth(date: Date): string {
  return format(date, 'd MMM', { locale: loc() });
}

export function formatDayShort(date: Date): string {
  return capitalize(format(date, 'EEE d MMM', { locale: loc() }));
}

export function formatWeekdayLong(date: Date): string {
  return capitalize(format(date, 'EEEE d MMMM', { locale: loc() }));
}

export function formatFullDate(date: Date): string {
  return capitalize(format(date, 'EEEE d MMMM yyyy', { locale: loc() }));
}

export function formatMonthYear(date: Date): string {
  return capitalize(format(date, 'MMMM yyyy', { locale: loc() }));
}

export function formatMonthShort(date: Date): string {
  return format(date, 'MMM', { locale: loc() });
}

export function formatShortDate(date: Date): string {
  if (currentLocale === 'en') return format(date, 'MM/dd/yyyy');
  return format(date, 'dd/MM/yyyy');
}

export function formatTime(date: Date): string {
  return format(date, 'HH:mm');
}

export function formatRelativeDay(date: Date, today: Date = new Date()): string {
  const a = startOfDay(date);
  const b = startOfDay(today);
  if (isSameDay(a, b)) return tr("Aujourd'hui");
  if (isSameDay(a, subDays(b, 1))) return tr('Hier');
  if (isSameDay(a, addDays(b, 1))) return tr('Demain');
  return formatDayShort(date);
}

export function formatWeekdayShortCapitalized(date: Date): string {
  return capitalize(format(date, 'EEE', { locale: loc() }));
}

export function getCalendarDays(monthDate: Date): Date[] {
  const first = startOfWeek(startOfMonth(monthDate), { weekStartsOn: 1 });
  const last = endOfWeek(endOfMonth(monthDate), { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: first, end: last });
  // Always render a 6-week grid so the calendar height stays stable.
  while (days.length < 42) {
    days.push(addDays(days[days.length - 1], 1));
  }
  return days;
}

export function addMonthsClamped(date: Date, amount: number): Date {
  return startOfMonth(addMonths(date, amount));
}

export function addYearsClamped(date: Date, amount: number): Date {
  return startOfYear(addYears(date, amount));
}

export {
  addDays,
  getDaysInMonth,
  isSameDay,
  isSameMonth,
  isSameYear,
  isValid,
  startOfDay,
  startOfMonth,
  startOfYear,
  getISOWeek,
  format,
};
