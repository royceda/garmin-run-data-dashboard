import { describe, expect, it } from 'vitest';
import {
  clamp,
  formatClock,
  formatDurationCompact,
  formatDurationLong,
  formatKm,
  formatNumber,
  formatPace,
  formatPercent,
  formatSignedPercent,
  formatSignedSeconds,
  initialsFromName,
  parseTimeToSeconds,
} from '../format';

describe('French running formatters', () => {
  it('formats distances with a French decimal comma', () => {
    expect(formatKm(10)).toBe('10,0');
    expect(formatKm(8.46)).toBe('8,5');
    expect(formatKm(8.456, 2)).toBe('8,46');
  });

  it('formats paces from seconds per kilometre', () => {
    expect(formatPace(300)).toBe('5:00');
    expect(formatPace(272)).toBe('4:32');
    expect(formatPace(272, true)).toBe('4:32 /km');
    expect(formatPace(null)).toBe('—');
    expect(formatPace(0)).toBe('—');
    expect(formatPace(Number.NaN)).toBe('—');
  });

  it('formats clocks with optional hours', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(2538)).toBe('42:18');
    expect(formatClock(4218)).toBe('1:10:18');
    expect(formatClock(-20)).toBe('0:00');
  });

  it('formats compact and long durations', () => {
    expect(formatDurationCompact(44 * 60 + 12)).toBe('44 min');
    expect(formatDurationCompact(2 * 3600 + 7 * 60 + 30)).toBe('2 h 07');
    expect(formatDurationLong(2538)).toBe('42 min 18 s');
    expect(formatDurationLong(2 * 3600 + 12 * 60)).toBe('2 h 12 min');
    expect(formatDurationLong(61)).toBe('1 min 01 s');
  });

  it('formats percentages and signed deltas', () => {
    expect(formatPercent(42.46, 1)).toBe('42,5 %');
    expect(formatSignedPercent(12.4)).toBe('+12 %');
    expect(formatSignedPercent(-3.5)).toBe('−4 %');
    expect(formatSignedPercent(0)).toBe('0 %');
    expect(formatSignedSeconds(4.6)).toBe('+5 s');
    expect(formatSignedSeconds(-7.2)).toBe('−7 s');
    expect(formatSignedSeconds(0)).toBe('0 s');
  });

  it('groups thousands with narrow no-break spaces', () => {
    expect(formatNumber(1234567)).toBe('1\u202f234\u202f567');
    expect(formatNumber(1234.5, 1)).toBe('1\u202f234,5');
  });

  it('parses m:ss and h:mm:ss inputs', () => {
    expect(parseTimeToSeconds('4:32')).toBe(272);
    expect(parseTimeToSeconds('1:02:03')).toBe(3723);
    expect(parseTimeToSeconds(' 5:00 ')).toBe(300);
    expect(parseTimeToSeconds('abc')).toBeNull();
    expect(parseTimeToSeconds('4')).toBeNull();
  });

  it('derives initials and clamps values', () => {
    expect(initialsFromName('Alex Martin')).toBe('AM');
    expect(initialsFromName('  ')).toBe('RU');
    expect(clamp(5, 10, 80)).toBe(10);
    expect(clamp(85, 10, 80)).toBe(80);
    expect(clamp(42, 10, 80)).toBe(42);
  });
});
