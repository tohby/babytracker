import { durationMs, type LogEvent } from '@/data/log-events';
import { dayTotals, eventsOnDay } from '@/lib/log-summary';

export type CompareMetric = 'sleep' | 'naps' | 'feeds' | 'nappies';
export const COMPARE_METRICS: readonly CompareMetric[] = ['sleep', 'naps', 'feeds', 'nappies'];

/** Days logged for both babies before a difference is mentioned. */
export const MIN_SHARED_DAYS = 3;
/** Sleep and nap length: a gap smaller than this isn't called a difference. */
export const MIN_GAP_MS = 15 * 60_000;
/** Feeds and nappies: a gap smaller than this share of the larger average isn't called a difference. */
export const MIN_GAP_RATIO = 0.15;

const isDuration = (metric: CompareMetric) => metric === 'sleep' || metric === 'naps';

/**
 * One baby's value for one day: sleep (ms), average daytime nap length (ms), feeds or nappies. Null when
 * there is nothing to compare: no logs that day, or (nap length) no finished daytime nap.
 */
export function dayValue(events: LogEvent[], dayStart: number, now: number, metric: CompareMetric): number | null {
  if (eventsOnDay(events, dayStart).length === 0) return null;
  const end = dayStart + 86_400_000;
  if (metric === 'naps') {
    const naps = events.filter((e) => {
      if (e.type !== 'sleep' || !e.endAt) return false;
      const start = Date.parse(e.startAt);
      const hour = new Date(start).getHours();
      return start >= dayStart && start < end && hour >= 6 && hour < 19;
    });
    return naps.length ? naps.reduce((sum, e) => sum + (durationMs(e) ?? 0), 0) / naps.length : null;
  }
  const totals = dayTotals(events, dayStart, Math.min(now, end));
  return metric === 'sleep' ? totals.sleepMs : metric === 'feeds' ? totals.feeds : totals.nappies;
}

export type TwinSeries = { babyId: string; values: (number | null)[]; average: number | null };

export type TwinComparison = {
  series: TwinSeries[];
  /** Days with a value for every baby; averages use only these, so a missed day doesn't skew one twin. */
  sharedDays: number;
  /** Enough shared days to say anything. */
  enough: boolean;
  /** Set for exactly two babies with enough days and a gap big enough to mention; otherwise null. */
  difference: { more: string; less: string; amount: number } | null;
};

/** Compares twins (or triplets) over `days` (day starts, oldest first) for one metric. */
export function compareTwins(babies: { id: string; events: LogEvent[] }[], days: readonly number[], now: number, metric: CompareMetric): TwinComparison {
  const raw = babies.map((baby) => days.map((day) => dayValue(baby.events, day, now, metric)));
  const shared = days.map((_, i) => raw.every((values) => values[i] !== null));
  const sharedDays = shared.filter(Boolean).length;
  const series = babies.map((baby, b) => {
    const usable = raw[b].filter((_, i) => shared[i]) as number[];
    return { babyId: baby.id, values: raw[b], average: usable.length ? usable.reduce((a, v) => a + v, 0) / usable.length : null };
  });
  const enough = sharedDays >= MIN_SHARED_DAYS;
  let difference: TwinComparison['difference'] = null;
  if (enough && series.length === 2 && series[0].average !== null && series[1].average !== null) {
    const [a, b] = series;
    const amount = Math.abs(a.average! - b.average!);
    const larger = Math.max(a.average!, b.average!);
    const big = isDuration(metric) ? amount >= MIN_GAP_MS : larger > 0 && amount / larger >= MIN_GAP_RATIO;
    if (big) difference = a.average! > b.average! ? { more: a.babyId, less: b.babyId, amount } : { more: b.babyId, less: a.babyId, amount };
  }
  return { series, sharedDays, enough, difference };
}
