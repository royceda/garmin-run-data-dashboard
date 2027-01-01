/** Formatting helpers tuned for running conventions (FR / EN / ES). */

export type FormatLocale = 'fr' | 'en' | 'es';

let currentLocale: FormatLocale = 'fr';

/** Locale used for decimals, thousands and percent spacing. Defaults to French. */
export function setFormatLocale(locale: FormatLocale): void {
  currentLocale = locale;
}

export function getFormatLocale(): FormatLocale {
  return currentLocale;
}

function decimalSeparator(): string {
  return currentLocale === 'en' ? '.' : ',';
}

function groupSeparator(): string {
  if (currentLocale === 'fr') return '\u202f';
  if (currentLocale === 'es') return '.';
  return ',';
}

function formatDecimal(value: number, digits: number): string {
  const fixed = value.toFixed(digits);
  if (currentLocale === 'en') return fixed;
  return fixed.replace('.', ',');
}

export function formatKm(value: number, digits = 1): string {
  return formatDecimal(value, digits);
}

export function formatPace(secondsPerKm: number | null | undefined, withUnit = false): string {
  if (secondsPerKm == null || !Number.isFinite(secondsPerKm) || secondsPerKm <= 0) return '—';
  const total = Math.round(secondsPerKm);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}${withUnit ? ' /km' : ''}`;
}

/** 42:18 or 1:12:34 */
export function formatClock(totalSeconds: number): string {
  const sec = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(sec / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  const seconds = sec % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** "2 h 12", "48 min" — compact for cards and totals. */
export function formatDurationCompact(totalSeconds: number): string {
  const sec = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(sec / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  if (hours > 0) {
    return currentLocale === 'en'
      ? `${hours}h ${String(minutes).padStart(2, '0')}`
      : `${hours} h ${String(minutes).padStart(2, '0')}`;
  }
  return `${minutes} min`;
}

/** "2 h 12 min 05 s" for subtitles and explanations. */
export function formatDurationLong(totalSeconds: number): string {
  const sec = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(sec / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  const seconds = sec % 60;
  if (hours > 0) return `${hours} h ${minutes} min`;
  return `${minutes} min ${String(seconds).padStart(2, '0')} s`;
}

export function formatPercent(value: number, digits = 0): string {
  const number = formatDecimal(value, digits);
  return currentLocale === 'en' ? `${number}%` : `${number} %`;
}

export function formatSignedPercent(value: number, digits = 0): string {
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  const number = `${sign}${formatDecimal(Math.abs(value), digits)}`;
  return currentLocale === 'en' ? `${number}%` : `${number} %`;
}

export function formatSignedSeconds(value: number): string {
  const rounded = Math.round(value);
  const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : '';
  return `${sign}${Math.abs(rounded)} s`;
}

export function formatNumber(value: number, digits = 0): string {
  const fixed = value.toFixed(digits);
  const [intPart, decimalPart] = fixed.split('.');
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, groupSeparator());
  return decimalPart ? `${grouped}${decimalSeparator()}${decimalPart}` : grouped;
}

/** Convert m:ss or h:mm:ss to seconds. Used by pace goals and quick inputs. */
export function parseTimeToSeconds(value: string): number | null {
  const parts = value.trim().split(':').map(Number);
  if (parts.some((part) => Number.isNaN(part))) return null;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}

export function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'RU';
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
