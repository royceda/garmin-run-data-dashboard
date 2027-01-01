import { afterEach, describe, expect, it } from 'vitest';
import { getLanguage, setLanguage, tr } from '../../i18n/core';
import { formatKm, formatNumber, formatPercent, setFormatLocale } from '../format';
import { dayLabels, formatMonthYear, formatWeekdayLong, setDateLocale } from '../dates';

afterEach(() => {
  setLanguage('fr');
  setFormatLocale('fr');
  setDateLocale('fr');
});

describe('i18n core', () => {
  it('defaults to French and returns the source string as-is', () => {
    expect(getLanguage()).toBe('fr');
    expect(tr('Aérobie')).toBe('Aérobie');
    expect(tr('Récupération')).toBe('Récupération');
  });

  it('translates shared labels to English and Spanish', () => {
    setLanguage('en');
    expect(tr('Aérobie')).toBe('Aerobic');
    expect(tr('Récupération')).toBe('Recovery');
    expect(tr('Sortie longue')).toBe('Long run');
    expect(tr('Semi-marathon')).toBe('Half marathon');
    expect(getLanguage()).toBe('en');

    setLanguage('es');
    expect(tr('Aérobie')).toBe('Aeróbica');
    expect(tr('Sortie longue')).toBe('Tirada larga');
    expect(tr('Marathon')).toBe('Maratón');
  });

  it('falls back to the French key when a translation is missing', () => {
    setLanguage('en');
    expect(tr('Texte sans traduction')).toBe('Texte sans traduction');
  });

  it('interpolates variables', () => {
    setLanguage('en');
    expect(tr('{description} Allure cible : {pace} /km.', { description: 'Tempo', pace: '4:40' })).toBe(
      'Tempo Target pace: 4:40 /km.',
    );
    setLanguage('es');
    expect(tr('{description} Allure cible : {pace} /km.', { description: 'Tempo', pace: '4:40' })).toBe(
      'Tempo Ritmo objetivo: 4:40 /km.',
    );
  });

  it('selects singular and plural forms from count', () => {
    setLanguage('en');
    expect(tr('{count} sortie|{count} sorties', { count: 0 })).toBe('0 run');
    expect(tr('{count} sortie|{count} sorties', { count: 1 })).toBe('1 run');
    expect(tr('{count} sortie|{count} sorties', { count: 3 })).toBe('3 runs');
    setLanguage('es');
    expect(tr('{count} sortie|{count} sorties', { count: 1 })).toBe('1 salida');
    expect(tr('{count} sortie|{count} sorties', { count: 3 })).toBe('3 salidas');
  });
});

describe('locale-aware formatting', () => {
  it('formats numbers, distances and percents per language', () => {
    expect(formatKm(8.46)).toBe('8,5');
    expect(formatPercent(42.5, 1)).toBe('42,5 %');
    expect(formatNumber(1234.5, 1)).toBe('1\u202f234,5');

    setFormatLocale('en');
    expect(formatKm(8.46)).toBe('8.5');
    expect(formatPercent(42.5, 1)).toBe('42.5%');
    expect(formatNumber(1234.5, 1)).toBe('1,234.5');

    setFormatLocale('es');
    expect(formatKm(8.46)).toBe('8,5');
    expect(formatPercent(42.5, 1)).toBe('42,5 %');
    expect(formatNumber(1234.5, 1)).toBe('1.234,5');
  });

  it('formats dates and weekday labels per language', () => {
    const january = new Date(2027, 0, 15);
    expect(formatMonthYear(january)).toBe('Janvier 2027');
    expect(dayLabels()[0]).toBe('Lun');

    setDateLocale('en');
    expect(formatMonthYear(january)).toBe('January 2027');
    expect(formatWeekdayLong(january)).toBe('Friday 15 January');
    expect(dayLabels()[0]).toBe('Mon');

    setDateLocale('es');
    expect(formatMonthYear(january)).toBe('Enero 2027');
    expect(dayLabels()[2]).toBe('Mié');
  });
});
