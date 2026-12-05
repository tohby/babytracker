import type { LogEvent } from '@/data/log-events';
import { compareTwins, dayValue } from '@/lib/twins-compare';

const MIN = 60_000;
const at = (day: number, hours: number, minutes = 0) => new Date(2026, 11, day, hours, minutes).getTime();
const days = (from: number, count: number) => Array.from({ length: count }, (_, i) => at(from + i, 0));
const NOW = at(10, 21);

let seq = 0;
function log(babyId: string, start: number, extra: Partial<LogEvent> = {}): LogEvent {
  const iso = new Date(start).toISOString();
  seq += 1;
  return { id: `e${seq}`, babyId, type: 'nappy', startAt: iso, nappy: { kind: 'wet' }, loggedBy: 'Ada', pendingSync: false, createdAt: iso, updatedAt: iso, ...extra };
}
const nap = (babyId: string, start: number, minutes: number) =>
  log(babyId, start, { type: 'sleep', nappy: undefined, endAt: new Date(start + minutes * MIN).toISOString() });

/** A nap of `minutes` at 10:00 on each of days 4–8 (5 days). */
const napsEveryDay = (babyId: string, minutes: number) => [4, 5, 6, 7, 8].map((d) => nap(babyId, at(d, 10), minutes));

describe('dayValue', () => {
  it('is null on a day with no logs', () => {
    expect(dayValue([], at(4, 0), NOW, 'feeds')).toBeNull();
  });

  it('averages daytime naps only', () => {
    const events = [nap('a', at(4, 10), 60), nap('a', at(4, 14), 30), nap('a', at(4, 20), 300)];
    expect(dayValue(events, at(4, 0), NOW, 'naps')).toBe(45 * MIN);
  });

  it('counts feeds and nappies', () => {
    const events = [log('a', at(4, 8)), log('a', at(4, 9)), log('a', at(4, 9, 30), { type: 'feed', nappy: undefined, bottle: { amountMl: 90, milk: 'formula' } })];
    expect(dayValue(events, at(4, 0), NOW, 'nappies')).toBe(2);
    expect(dayValue(events, at(4, 0), NOW, 'feeds')).toBe(1);
  });
});

describe('compareTwins', () => {
  it('names the twin who naps longer when the gap is 15 minutes or more', () => {
    const result = compareTwins([{ id: 'a', events: napsEveryDay('a', 60) }, { id: 'b', events: napsEveryDay('b', 80) }], days(4, 7), NOW, 'naps');
    expect(result.sharedDays).toBe(5);
    expect(result.difference).toEqual({ more: 'b', less: 'a', amount: 20 * MIN });
  });

  it('says nothing for a small gap', () => {
    const result = compareTwins([{ id: 'a', events: napsEveryDay('a', 60) }, { id: 'b', events: napsEveryDay('b', 70) }], days(4, 7), NOW, 'naps');
    expect(result.enough).toBe(true);
    expect(result.difference).toBeNull();
  });

  it('needs 3 days logged for both', () => {
    const a = napsEveryDay('a', 60);
    const b = [nap('b', at(4, 10), 120), nap('b', at(5, 10), 120)];
    const result = compareTwins([{ id: 'a', events: a }, { id: 'b', events: b }], days(4, 7), NOW, 'naps');
    expect(result.sharedDays).toBe(2);
    expect(result.enough).toBe(false);
    expect(result.difference).toBeNull();
  });

  it('averages only shared days, so a day logged for one twin doesn’t skew it', () => {
    const a = [...napsEveryDay('a', 60), nap('a', at(9, 10), 240)];
    const result = compareTwins([{ id: 'a', events: a }, { id: 'b', events: napsEveryDay('b', 60) }], days(4, 7), NOW, 'naps');
    expect(result.series[0].average).toBe(60 * MIN);
    expect(result.difference).toBeNull();
  });

  it('uses a 15% rule for counts', () => {
    const nappies = (babyId: string, perDay: number) => [4, 5, 6].flatMap((d) => Array.from({ length: perDay }, (_, i) => log(babyId, at(d, 8 + i))));
    expect(compareTwins([{ id: 'a', events: nappies('a', 7) }, { id: 'b', events: nappies('b', 8) }], days(4, 3), NOW, 'nappies').difference).toBeNull();
    expect(compareTwins([{ id: 'a', events: nappies('a', 6) }, { id: 'b', events: nappies('b', 8) }], days(4, 3), NOW, 'nappies').difference).toEqual({ more: 'b', less: 'a', amount: 2 });
  });

  it('never names a difference between triplets', () => {
    const result = compareTwins(
      [{ id: 'a', events: napsEveryDay('a', 30) }, { id: 'b', events: napsEveryDay('b', 90) }, { id: 'c', events: napsEveryDay('c', 60) }],
      days(4, 7),
      NOW,
      'naps',
    );
    expect(result.enough).toBe(true);
    expect(result.difference).toBeNull();
    expect(result.series.map((s) => s.average)).toEqual([30 * MIN, 90 * MIN, 60 * MIN]);
  });
});
