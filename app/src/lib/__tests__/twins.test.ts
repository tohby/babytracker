import type { LogEvent } from '@/data/log-events';
import { twinsSinceLast } from '@/lib/log-summary';
import type { Baby } from '@/lib/onboarding/endpoints';
import { bothSelection, resolveSelection, selectedGroup, twinsOf } from '@/lib/twins';

const baby = (id: string, twin_group: string | null = null): Baby => ({
  id, name: id.toUpperCase(), birth_date: '2026-04-12', timezone: 'Africa/Lagos', feeding_method: null, usual_wake_time: null, twin_group,
});

const ada = baby('ada', 'g1');
const ben = baby('ben', 'g1');
const cleo = baby('cleo');

describe('twinsOf', () => {
  it('returns the whole group for a twin', () => {
    expect(twinsOf(ada, [ada, ben, cleo])).toEqual([ada, ben]);
  });

  it('is empty for a single baby', () => {
    expect(twinsOf(cleo, [ada, ben, cleo])).toEqual([]);
  });

  it('is empty when only one twin is shared with this account', () => {
    expect(twinsOf(ada, [ada, cleo])).toEqual([]);
  });

  it('copes with babies cached before twin_group existed', () => {
    const cached = { ...cleo, twin_group: undefined } as unknown as Baby;
    expect(twinsOf(cached, [cached])).toEqual([]);
  });
});

describe('resolveSelection', () => {
  it('shows the picked baby, with their twins listed', () => {
    expect(resolveSelection('ben', [ada, ben, cleo])).toEqual({ baby: ben, twins: [ada, ben], showingBoth: false });
  });

  it('falls back to the first baby when nothing or an unknown baby is picked', () => {
    expect(resolveSelection(null, [cleo, ada, ben]).baby).toBe(cleo);
    expect(resolveSelection('gone', [cleo]).baby).toBe(cleo);
  });

  it('shows twins together in Both mode, first twin in front', () => {
    expect(resolveSelection(bothSelection('g1'), [cleo, ada, ben])).toEqual({ baby: ada, twins: [ada, ben], showingBoth: true });
  });

  it('leaves Both mode when the group no longer has two babies (a twin was removed)', () => {
    expect(resolveSelection(bothSelection('g1'), [ada, cleo])).toEqual({ baby: ada, twins: [], showingBoth: false });
  });

  it('reads the group back from a selection', () => {
    expect(selectedGroup(bothSelection('g1'))).toBe('g1');
    expect(selectedGroup('ada')).toBeNull();
    expect(selectedGroup(null)).toBeNull();
  });
});

describe('twinsSinceLast', () => {
  const now = new Date(2026, 10, 21, 14, 0).getTime();
  const at = (h: number, m = 0) => new Date(2026, 10, 21, h, m).toISOString();
  let n = 0;
  const event = (babyId: string, type: LogEvent['type'], startAt: string, endAt?: string): LogEvent => ({
    id: `e${++n}`, babyId, type, startAt, endAt, loggedBy: 'Kemi', pendingSync: false, createdAt: startAt, updatedAt: startAt,
  });

  it('headlines the twin fed longest ago and counts naps per twin', () => {
    const events = {
      ada: [event('ada', 'sleep', at(12), at(13)), event('ada', 'feed', at(12, 50)), event('ada', 'sleep', at(9), at(10))],
      ben: [event('ben', 'nursing', at(13, 10), at(13, 25)), event('ben', 'sleep', at(10), at(11))],
    };
    const summary = twinsSinceLast([ada, ben], events, now);

    expect(summary.lastFeedAt).toEqual({ ada: Date.parse(at(12, 50)), ben: Date.parse(at(13, 10)) });
    expect(summary.oldestFeedAt).toBe(Date.parse(at(12, 50)));
    expect(summary.naps).toEqual({ ada: 2, ben: 1 });
    expect(summary.totalNaps).toBe(3);
  });

  it('handles a twin with no logs yet', () => {
    const summary = twinsSinceLast([ada, ben], { ada: [event('ada', 'feed', at(11))] }, now);
    expect(summary.lastFeedAt.ben).toBeNull();
    expect(summary.oldestFeedAt).toBe(Date.parse(at(11)));
    expect(summary.totalNaps).toBe(0);
  });

  it('has no headline feed when neither twin has fed', () => {
    expect(twinsSinceLast([ada, ben], {}, now).oldestFeedAt).toBeNull();
  });
});
