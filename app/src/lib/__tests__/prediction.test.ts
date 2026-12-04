import type { LogEvent } from '@/data/log-events';
import { NAPS_NEEDED, predictNextNap } from '@/lib/prediction';

const MIN = 60_000;

// Local times, so the age and rhythm maths (which use the device clock) hold in any time zone.
const at = (hours: number, minutes = 0, dayOffset = 0) => new Date(2026, 10, 21 + dayOffset, hours, minutes).getTime();
const NOW = at(14, 0);

/** Four months old on NOW's date: 90–120 minute wake windows, three naps a day. */
const FOUR_MONTHS = '2026-07-21';

let seq = 0;
function sleep(start: number, minutes: number | null, extra: Partial<LogEvent> = {}): LogEvent {
  const iso = new Date(start).toISOString();
  return {
    id: `e${++seq}`,
    babyId: 'b1',
    type: 'sleep',
    startAt: iso,
    endAt: minutes === null ? undefined : new Date(start + minutes * MIN).toISOString(),
    loggedBy: 'Ada',
    pendingSync: false,
    createdAt: iso,
    updatedAt: iso,
    ...extra,
  };
}

function feed(time: number): LogEvent {
  return { ...sleep(time, null), type: 'bottle', bottle: { amountMl: 120, milk: 'formula' } } as LogEvent;
}

/** Sleeps separated by the given wake windows (minutes), each sleep `napMinutes` long, starting at `first`. */
function napsWithGaps(first: number, gaps: number[], napMinutes = 60): LogEvent[] {
  const events = [sleep(first, napMinutes)];
  let end = first + napMinutes * MIN;
  for (const gap of gaps) {
    const start = end + gap * MIN;
    events.push(sleep(start, napMinutes));
    end = start + napMinutes * MIN;
  }
  return events;
}

function predicted(result: ReturnType<typeof predictNextNap>) {
  if (result.state !== 'predicted') throw new Error(`expected a prediction, got ${result.state}`);
  return result;
}

describe('too young to predict', () => {
  it('does not predict before 8 weeks (55 days)', () => {
    expect(predictNextNap(napsWithGaps(at(8), [60, 60, 60]), '2026-09-27', NOW)).toEqual({ state: 'too-young' });
  });

  it('predicts from 8 weeks (56 days)', () => {
    expect(predictNextNap(napsWithGaps(at(8), [60, 60, 60]), '2026-09-26', NOW).state).toBe('predicted');
  });

  it('skips the age check when the birth date is unknown', () => {
    expect(predictNextNap(napsWithGaps(at(8), [60, 60, 60]), null, NOW).state).toBe('predicted');
  });
});

describe('before any sleep is logged: the age-based rhythm', () => {
  // A 4-month-old waking at 07:00 naps at 08:30, 11:45 and a 15:00 catnap (lib/onboarding/age dailyRhythm).
  it('gives the next nap of the day with a 30-minute window', () => {
    const result = predicted(predictNextNap([], FOUR_MONTHS, at(9, 0)));

    expect(result).toMatchObject({ basis: 'age', windowStart: at(11, 45), windowEnd: at(12, 15), lastNapMs: null });
    expect(result.typicalWakeWindowMs).toEqual({ min: 90 * MIN, max: 120 * MIN });
  });

  it('keeps a nap as "next" while its window is still open', () => {
    expect(predicted(predictNextNap([], FOUR_MONTHS, at(8, 45))).windowStart).toBe(at(8, 30));
  });

  it('moves to tomorrow’s first nap after the last nap of the day', () => {
    expect(predicted(predictNextNap([], FOUR_MONTHS, at(16, 0))).windowStart).toBe(at(8, 30, 1));
  });

  it('follows the usual wake time', () => {
    expect(predicted(predictNextNap([], FOUR_MONTHS, at(9, 0), '06:00')).windowStart).toBe(at(10, 45));
  });

  it('ignores other kinds of logs', () => {
    expect(predicted(predictNextNap([feed(at(8))], FOUR_MONTHS, at(9, 0))).basis).toBe('age');
  });

  it('is still learning when there is no birth date either', () => {
    expect(predictNextNap([], null, NOW)).toEqual({ state: 'learning', napsLogged: 0, napsNeeded: NAPS_NEEDED });
  });
});

describe('learning from the first few sleeps', () => {
  it('counts finished sleeps until there are enough', () => {
    expect(predictNextNap([sleep(at(9), 45)], FOUR_MONTHS, NOW)).toEqual({ state: 'learning', napsLogged: 1, napsNeeded: 3 });
    expect(predictNextNap(napsWithGaps(at(9), [90]), FOUR_MONTHS, NOW)).toEqual({ state: 'learning', napsLogged: 2, napsNeeded: 3 });
  });

  it('does not count a sleep that is still running', () => {
    const events = [...napsWithGaps(at(9), [90]), sleep(at(13), null)];
    expect(predictNextNap(events, FOUR_MONTHS, NOW)).toMatchObject({ state: 'learning', napsLogged: 2 });
  });
});

describe('predicting from this baby’s logs', () => {
  it('adds the median wake window to the end of the last sleep', () => {
    // 30-minute naps from 07:00 with gaps of 100, 80 and 120 minutes; the last runs 13:30–14:00.
    const events = napsWithGaps(at(7), [100, 80, 120], 30);
    const result = predicted(predictNextNap(events, FOUR_MONTHS, NOW));

    expect(result).toMatchObject({
      basis: 'logs',
      wakeWindowMs: 100 * MIN,
      awakeSince: at(14, 0),
      windowStart: at(15, 40),
      windowEnd: at(16, 10),
      lastNapMs: 30 * MIN,
    });
  });

  it('averages the middle two when there is an even number of gaps', () => {
    const events = napsWithGaps(at(6), [80, 90, 110, 120], 20);
    expect(predicted(predictNextNap(events, FOUR_MONTHS, NOW)).wakeWindowMs).toBe(100 * MIN);
  });

  it('is not pulled off by one unusual gap', () => {
    const events = napsWithGaps(at(5), [90, 95, 100, 300], 15);
    expect(predicted(predictNextNap(events, FOUR_MONTHS, at(20))).wakeWindowMs).toBe(97.5 * MIN);
  });

  it('does not depend on the order the logs arrive in', () => {
    const events = napsWithGaps(at(7), [100, 80, 120], 30);
    const shuffled = [events[2], events[0], events[3], events[1]];
    expect(predictNextNap(shuffled, FOUR_MONTHS, NOW)).toEqual(predictNextNap(events, FOUR_MONTHS, NOW));
  });

  it('ignores feeds and other logs between sleeps', () => {
    const events = napsWithGaps(at(7), [100, 80, 120], 30);
    const withFeeds = [...events, feed(at(8)), feed(at(11))];
    expect(predictNextNap(withFeeds, FOUR_MONTHS, NOW)).toEqual(predictNextNap(events, FOUR_MONTHS, NOW));
  });

  it('ignores a running sleep and predicts from the last finished one', () => {
    const events = napsWithGaps(at(7), [100, 80, 120], 30);
    const result = predicted(predictNextNap([...events, sleep(at(15), null)], FOUR_MONTHS, at(15, 30)));
    expect(result.awakeSince).toBe(at(14, 0));
  });

  it('leaves out overnight gaps of 6 hours or more', () => {
    // Yesterday: three naps 90 minutes apart, then bedtime; today: one more nap 7 hours later.
    const yesterday = napsWithGaps(at(9, 0, -1), [90, 90], 60);
    const today = sleep(at(8), 60);
    const result = predicted(predictNextNap([...yesterday, today], FOUR_MONTHS, NOW));

    // Only two usable gaps, so it falls back to the age window: the middle of 90–120 minutes.
    expect(result).toMatchObject({ basis: 'age', wakeWindowMs: 105 * MIN, awakeSince: at(9, 0) });
  });

  it('only learns from the last 7 days', () => {
    const old = napsWithGaps(at(8, 0, -9), [200, 200, 200], 30);
    const recent = napsWithGaps(at(7), [90, 100, 110], 30);
    expect(predicted(predictNextNap([...old, ...recent], FOUR_MONTHS, at(20))).wakeWindowMs).toBe(100 * MIN);
  });

  it('skips overlapping sleeps (a nap logged twice)', () => {
    const events = napsWithGaps(at(7), [100, 80, 120], 30);
    const duplicate = sleep(at(7), 30);
    expect(predicted(predictNextNap([...events, duplicate], FOUR_MONTHS, NOW)).wakeWindowMs).toBe(100 * MIN);
  });

  it('uses the age window until there are 3 usable gaps', () => {
    const events = napsWithGaps(at(9), [60, 60], 30);
    expect(predicted(predictNextNap(events, FOUR_MONTHS, NOW))).toMatchObject({ basis: 'age', wakeWindowMs: 105 * MIN });
  });

  it('uses a 90–150 minute default window when the birth date is unknown', () => {
    const events = napsWithGaps(at(9), [60, 60], 30);
    expect(predicted(predictNextNap(events, null, NOW))).toMatchObject({
      basis: 'age',
      wakeWindowMs: 120 * MIN,
      typicalWakeWindowMs: { min: 90 * MIN, max: 150 * MIN },
    });
  });

  it('switches to the older age window as the baby grows', () => {
    const events = napsWithGaps(at(9), [60, 60], 30);
    // 8 months old: 150–210 minute windows.
    expect(predicted(predictNextNap(events, '2026-03-21', NOW)).wakeWindowMs).toBe(180 * MIN);
  });

  // Known gap (2026-12-04): if nothing has been logged for a day, the window is long past and Today shows
  // "Nap time now" until the next sleep is logged. Decide the behaviour, then replace this with a test.
  it.todo('moves on from a window that ended long ago');
});
