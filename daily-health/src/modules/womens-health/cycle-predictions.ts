import { addDays } from '../../common/time/dhaka-time.js';
import type { CyclePhase } from '../../shared-contracts/womens-health.contract.js';

/**
 * Ovulation day ≈ cycle length − 14 (the luteal phase is ~14 days), counted with the
 * period's first day as day 1: a 28-day cycle ovulates on day 14 (owner's Flo guide, 2026-12-03).
 */
const LUTEAL_DAYS = 14;
/**
 * Sperm survive ~5 days and the egg only 12–24 hours, so the fertile window is the
 * 5 days before ovulation and ovulation day itself (owner's Flo guide, 2026-12-03).
 */
const FERTILE_BEFORE = 5;
const FERTILE_AFTER = 0;

export interface PeriodDates {
  startDate: string;
  endDate: string | null;
}

export interface CycleStats {
  avgCycleDays: number;
  avgPeriodDays: number;
}

export interface CycleStatsWithRange extends CycleStats {
  /** Shortest and longest logged cycle; null with fewer than 2. */
  minCycleDays: number | null;
  maxCycleDays: number | null;
}

export interface CyclePrediction extends CycleStatsWithRange {
  cycleDay: number | null;
  phase: CyclePhase;
  nextPeriodStart: string | null;
  nextPeriodEnd: string | null;
  ovulationDate: string | null;
  fertileStart: string | null;
  fertileEnd: string | null;
  daysUntilNextPeriod: number | null;
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** Length of each period (start → next start), in the order given (ascending). */
export function cycleLengths(periods: readonly PeriodDates[]): (number | null)[] {
  return periods.map((p, i) => {
    const next = periods[i + 1];
    return next ? daysBetween(p.startDate, next.startDate) : null;
  });
}

export function periodLength(p: PeriodDates): number | null {
  return p.endDate ? daysBetween(p.startDate, p.endDate) + 1 : null;
}

/**
 * Averages from the logged periods (ascending by start), falling back to the
 * user's own settings until there is data: one real cycle is enough to beat a
 * default, since the user can always correct it. Every logged cycle counts, as in
 * the owner's Flo guide (section 3: sum of all cycle lengths ÷ number of cycles).
 */
export function cycleStats(periods: readonly PeriodDates[], fallback: CycleStats): CycleStatsWithRange {
  const cycles = cycleLengths(periods).filter((n): n is number => n !== null && n > 0);
  const lengths = periods.map(periodLength).filter((n): n is number => n !== null && n >= 1);
  return {
    avgCycleDays: cycles.length ? Math.round(mean(cycles)) : fallback.avgCycleDays,
    avgPeriodDays: lengths.length ? Math.round(mean(lengths)) : fallback.avgPeriodDays,
    minCycleDays: cycles.length >= 2 ? Math.min(...cycles) : null,
    maxCycleDays: cycles.length >= 2 ? Math.max(...cycles) : null,
  };
}

/**
 * Where today falls and what comes next, by the owner's Flo guide only: next period =
 * last start + average cycle, ovulation on cycle day (average − 14). Logged ovulation
 * tests and temperatures are kept but do not move these dates. `periods` ascending by start.
 */
export function predictCycle(periods: readonly PeriodDates[], fallback: CycleStats, today: string): CyclePrediction {
  const stats = cycleStats(periods, fallback);
  const last = periods.at(-1);
  if (!last) {
    return {
      ...stats,
      cycleDay: null,
      phase: 'UNKNOWN',
      nextPeriodStart: null,
      nextPeriodEnd: null,
      ovulationDate: null,
      fertileStart: null,
      fertileEnd: null,
      daysUntilNextPeriod: null,
    };
  }

  const cycleDay = daysBetween(last.startDate, today) + 1;
  const nextPeriodStart = addDays(last.startDate, stats.avgCycleDays);
  // Day N of the cycle is start + (N − 1) days.
  const ovulationDate = addDays(last.startDate, stats.avgCycleDays - LUTEAL_DAYS - 1);
  const fertileStart = addDays(ovulationDate, -FERTILE_BEFORE);
  const fertileEnd = addDays(ovulationDate, FERTILE_AFTER);
  // An open period counts as going on until its usual length has passed.
  const currentPeriodEnd = last.endDate ?? addDays(last.startDate, stats.avgPeriodDays - 1);

  let phase: CyclePhase;
  if (today <= currentPeriodEnd) phase = 'PERIOD';
  // Late only once the expected day has passed (owner's Flo guide, 2026-12-03).
  else if (today > nextPeriodStart) phase = 'LATE';
  else if (today >= fertileStart && today <= fertileEnd) phase = 'FERTILE';
  else if (today < fertileStart) phase = 'FOLLICULAR';
  else phase = 'LUTEAL';

  return {
    ...stats,
    cycleDay,
    phase,
    nextPeriodStart,
    nextPeriodEnd: addDays(nextPeriodStart, stats.avgPeriodDays - 1),
    ovulationDate,
    fertileStart,
    fertileEnd,
    daysUntilNextPeriod: daysBetween(today, nextPeriodStart),
  };
}

/**
 * What the app would have predicted for each period's start, from the periods
 * before it (the guide, section 7: compare the estimate with the real date).
 * Ascending in, ascending out; the first period has nothing to compare with.
 */
export function predictedStarts(periods: readonly PeriodDates[], fallback: CycleStats): (string | null)[] {
  return periods.map((_, i) => {
    if (i === 0) return null;
    const before = periods.slice(0, i);
    return addDays(before[i - 1]!.startDate, cycleStats(before, fallback).avgCycleDays);
  });
}

/** Naegele's rule: due date = LMP + 280 days. */
export const PREGNANCY_DAYS = 280;

export function pregnancyProgress(lmpDate: string, today: string) {
  const elapsed = Math.max(0, daysBetween(lmpDate, today));
  const week = Math.floor(elapsed / 7);
  return {
    dueDate: addDays(lmpDate, PREGNANCY_DAYS),
    week,
    dayOfWeek: elapsed % 7,
    trimester: (week < 13 ? 1 : week < 27 ? 2 : 3) as 1 | 2 | 3,
    daysLeft: Math.max(0, PREGNANCY_DAYS - elapsed),
  };
}

function mean(values: readonly number[]): number {
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}
