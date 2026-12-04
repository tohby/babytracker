import type { LogEvent } from '@/data/log-events';
import { mergeTwinEvents } from '@/lib/twins-timeline';

let seq = 0;
function event(babyId: string, startAt: string, extra: Partial<LogEvent> = {}): LogEvent {
  seq += 1;
  return {
    id: `e${seq}`,
    babyId,
    type: 'nappy',
    startAt,
    nappy: { kind: 'wet' },
    loggedBy: 'Ada',
    pendingSync: false,
    createdAt: `2026-12-04T10:00:0${seq % 10}Z`,
    updatedAt: `2026-12-04T10:00:0${seq % 10}Z`,
    ...extra,
  };
}

describe('mergeTwinEvents', () => {
  it('merges an entry logged for both twins into one row', () => {
    const rows = mergeTwinEvents([event('ada', '2026-12-04T09:00:00Z'), event('ben', '2026-12-04T09:00:00Z', { pendingSync: true })]);
    expect(rows).toHaveLength(1);
    expect(rows[0].babyIds).toEqual(['ada', 'ben']);
  });

  it('keeps entries apart when anything about them differs', () => {
    const rows = mergeTwinEvents([
      event('ada', '2026-12-04T09:00:00Z'),
      event('ben', '2026-12-04T09:00:00Z', { nappy: { kind: 'dirty' } }),
      event('ben', '2026-12-04T09:01:00Z'),
      event('ben', '2026-12-04T09:00:00Z', { note: 'rash' }),
    ]);
    expect(rows.map((row) => row.babyIds)).toEqual([['ben'], ['ada'], ['ben'], ['ben']]);
  });

  it('never puts one baby in a row twice', () => {
    const rows = mergeTwinEvents([event('ada', '2026-12-04T09:00:00Z'), event('ada', '2026-12-04T09:00:00Z'), event('ben', '2026-12-04T09:00:00Z')]);
    expect(rows.map((row) => row.babyIds)).toEqual([['ada', 'ben'], ['ada']]);
  });

  it('sorts newest first and names twins in the given order', () => {
    const rows = mergeTwinEvents(
      [event('ada', '2026-12-04T08:00:00Z'), event('ben', '2026-12-04T10:00:00Z'), event('ada', '2026-12-04T10:00:00Z')],
      ['ada', 'ben'],
    );
    expect(rows.map((row) => [row.event.startAt, row.babyIds])).toEqual([
      ['2026-12-04T10:00:00Z', ['ada', 'ben']],
      ['2026-12-04T08:00:00Z', ['ada']],
    ]);
    expect(rows[0].event.babyId).toBe('ada');
  });

  it('merges sleeps only when start and end match', () => {
    const rows = mergeTwinEvents([
      event('ada', '2026-12-04T09:00:00Z', { type: 'sleep', nappy: undefined, endAt: '2026-12-04T10:00:00Z' }),
      event('ben', '2026-12-04T09:00:00Z', { type: 'sleep', nappy: undefined, endAt: '2026-12-04T10:20:00Z' }),
    ]);
    expect(rows).toHaveLength(2);
  });
});
