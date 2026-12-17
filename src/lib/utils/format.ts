import { get } from 'svelte/store';
import type { Locales } from '#lib/i18n/i18n-types.ts';
import { locale } from '#lib/i18n/index.ts';
import { toIntlLocaleTag } from '#lib/i18n/locale-tag.ts';
import {
  formatRussianDayMonth,
  formatRussianDayMonthYear,
  formatRussianMonth,
  formatRussianMonthShort,
  type MonthGrammaticalCase
} from './month-ru';

export type { MonthGrammaticalCase };

let formatLocaleOverride: Locales | undefined;

/** Keep in sync with setLocale in the root layout (SSR + client). */
export function setFormatLocale(loc: Locales): void {
  formatLocaleOverride = loc;
}

function resolveLocale(explicit?: Locales): Locales {
  if (explicit) return explicit;
  if (formatLocaleOverride) return formatLocaleOverride;
  try {
    return get(locale);
  } catch {
    return 'en';
  }
}

function resolveIntlTag(explicit?: Locales): string {
  return toIntlLocaleTag(resolveLocale(explicit));
}

function parseYm(ym: string): Date {
  const [year, month] = ym.split('-').map(Number);
  return new Date(year, month - 1, 1);
}

/** Always ₽ suffix (ru-RU Intl), independent of UI language. */
const RUB_FORMATTER = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
});

/**
 * Format amount in kopecks to RUB currency string (e.g. "1 234 ₽").
 */
export function formatAmount(kopecks: number, _loc?: Locales): string {
  return RUB_FORMATTER.format(kopecks / 100);
}

/** Compact chart-axis number (e.g. "20K" / "20 тыс."). */
export function formatCompactNumber(value: number, loc?: Locales): string {
  return new Intl.NumberFormat(resolveIntlTag(loc), {
    notation: 'compact',
    compactDisplay: 'short',
    maximumFractionDigits: 1
  }).format(value);
}

/**
 * Format date string to full date (locale-aware).
 */
export function formatDate(dateStr: string, loc?: Locales): string {
  const date = new Date(dateStr);
  if (resolveLocale(loc) === 'ru') {
    return formatRussianDayMonthYear(date, 'genitive');
  }
  return new Intl.DateTimeFormat(resolveIntlTag(loc), {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date);
}

/**
 * Format date string to short format (locale-aware).
 */
export function formatDateShort(dateStr: string, loc?: Locales): string {
  const date = new Date(dateStr);
  if (resolveLocale(loc) === 'ru') {
    return formatRussianDayMonth(date, 'genitive');
  }
  return new Intl.DateTimeFormat(resolveIntlTag(loc), {
    day: 'numeric',
    month: 'short'
  }).format(date);
}

/**
 * Format Date object to long calendar label (locale-aware).
 */
export function formatDateLong(date: Date, loc?: Locales): string {
  if (resolveLocale(loc) === 'ru') {
    return formatRussianDayMonthYear(date, 'genitive');
  }
  return new Intl.DateTimeFormat(resolveIntlTag(loc), {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date);
}

/**
 * Format YYYY-MM (locale-aware). For Russian, pass `grammaticalCase` in phrases (к марту, в марте…).
 */
export function formatMonth(
  ym: string,
  loc?: Locales,
  grammaticalCase: MonthGrammaticalCase = 'nominative'
): string {
  if (resolveLocale(loc) === 'ru') {
    return formatRussianMonth(ym, grammaticalCase);
  }
  return new Intl.DateTimeFormat(resolveIntlTag(loc), {
    month: 'short',
    year: 'numeric'
  }).format(parseYm(ym));
}

/**
 * Format YYYY-MM string to month only label (charts).
 */
export function formatMonthShort(ym: string, loc?: Locales): string {
  if (resolveLocale(loc) === 'ru') {
    return formatRussianMonthShort(ym);
  }
  return new Intl.DateTimeFormat(resolveIntlTag(loc), { month: 'short' }).format(parseYm(ym));
}

/**
 * Format YYYY-MM string to short chart label (e.g. "Jan '25" / "мар '25").
 */
export function formatMonthChart(ym: string, loc?: Locales): string {
  const [year, month] = ym.split('-').map(Number);
  const shortYear = String(year).slice(-2);
  if (resolveLocale(loc) === 'ru') {
    return `${formatRussianMonthShort(ym)} '${shortYear}`;
  }
  const monthStr = new Intl.DateTimeFormat(resolveIntlTag(loc), { month: 'short' }).format(
    new Date(year, month - 1, 1)
  );
  return `${monthStr} '${shortYear}`;
}

/** Signed rubles change (kopecks) for month-over-month labels, e.g. +1 234 ₽ */
export function formatDeltaKopecks(kopecks: number, loc?: Locales): string {
  const n = Math.round(kopecks);
  if (n === 0) return formatAmount(0, loc);
  const formatted = formatAmount(Math.abs(n), loc);
  return n > 0 ? `+${formatted}` : `−${formatted}`;
}

export function formatDeltaPercent(value: number | null, digits = 1): string {
  if (value === null) return '—';
  const rounded = Number(value.toFixed(digits));
  if (rounded === 0) return '0%';
  return rounded > 0 ? `+${rounded}%` : `${rounded}%`;
}

/** Locale-aware integer for counts (e.g. "20" / "1 000"). */
export function formatCount(value: number, loc?: Locales): string {
  return new Intl.NumberFormat(resolveIntlTag(loc), { maximumFractionDigits: 0 }).format(value);
}
