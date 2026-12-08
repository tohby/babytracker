import { eventToMutation, snapshotToEvent } from '../log-sync';
import { isRunningTimer, splitRunning, timerElapsedMs, timerState, type LogEvent } from '../log-events';

const base = { loggedBy: 'Tobi', pendingSync: false, createdAt: '2026-12-08T09:00:00Z', updatedAt: '2026-12-08T09:00:00Z' };
const running = (id: string, babyId: string, startAt: string, extra: Partial<LogEvent> = {}): LogEvent =>
  ({ ...base, id, babyId, type: 'sleep', startAt, timer: { pausedMs: 0 }, ...extra });

test('a running timer is an event with a timer payload and no end', () => {
  expect(isRunningTimer(running('a', 'baby', '2026-12-08T10:00:00Z'))).toBe(true);
  expect(isRunningTimer(running('a', 'baby', '2026-12-08T10:00:00Z', { endAt: '2026-12-08T10:40:00Z' }))).toBe(false);
  expect(isRunningTimer(running('a', 'baby', '2026-12-08T10:00:00Z', { deletedAt: '2026-12-08T10:05:00Z' }))).toBe(false);
  expect(isRunningTimer({ ...base, id: 'b', babyId: 'baby', type: 'sleep', startAt: '2026-12-08T10:00:00Z' })).toBe(false);
  expect(isRunningTimer(running('a', 'baby', '2026-12-08T10:00:00Z', { type: 'feed' }))).toBe(false);
});

test('splits running timers out of the entries, one per baby, newest shown', () => {
  const finished: LogEvent = { ...base, id: 'done', babyId: 'baby', type: 'nappy', startAt: '2026-12-08T08:00:00Z', nappy: { kind: 'wet' } };
  const older = running('older', 'baby', '2026-12-08T10:00:00Z');
  const newer = running('newer', 'baby', '2026-12-08T10:05:00Z');
  const twin = running('twin', 'twin', '2026-12-08T09:00:00Z', { type: 'nursing', loggedBy: 'Sam', timer: { pausedMs: 0, side: 'left', sideStartedAt: '2026-12-08T09:00:00Z', sideMs: { left: 0, right: 0 } } });

  const { entries, timers } = splitRunning([finished, older, newer, twin]);
  expect(entries).toEqual([finished]);
  expect(timers).toEqual([
    { id: 'newer', kind: 'sleep', babyId: 'baby', startedAt: newer.startAt, loggedBy: 'Tobi', pausedMs: 0 },
    { id: 'twin', kind: 'nursing', babyId: 'twin', startedAt: twin.startAt, loggedBy: 'Sam', pausedMs: 0, side: 'left', sideStartedAt: twin.startAt, sideMs: { left: 0, right: 0 } },
  ]);
  // Once the newer one stops, the other phone's timer shows so it can be stopped or discarded.
  expect(splitRunning([older, { ...newer, timer: undefined, endAt: '2026-12-08T10:30:00Z' }]).timers.map((timer) => timer.id)).toEqual(['older']);
});

test('timer state round-trips through the events API, and stopping drops it', () => {
  const paused = running('a', 'baby', '2026-12-08T10:00:00Z', { timer: { pausedMs: 60_000, pausedAt: '2026-12-08T10:20:00Z' } });
  const mutation = eventToMutation(paused, 'm');
  expect(mutation).toMatchObject({ ended_at: null, payload: { timer: { pausedMs: 60_000, pausedAt: '2026-12-08T10:20:00Z' } } });

  const snapshot = { id: 'a', baby_id: 'baby', type: 'sleep' as const, occurred_at: paused.startAt, ended_at: null, payload: mutation.payload, note: null, deleted_at: null, change_number: 4, logged_by: 1, logged_by_name: 'Tobi', created_at: base.createdAt, updated_at: base.updatedAt };
  const [timer] = splitRunning([snapshotToEvent(snapshot)]).timers;
  expect(timerElapsedMs(timer, Date.parse('2026-12-08T11:00:00Z'))).toBe(19 * 60_000);

  const stopped = snapshotToEvent({ ...snapshot, ended_at: '2026-12-08T10:20:00Z', payload: {}, change_number: 5 });
  expect(splitRunning([stopped])).toEqual({ entries: [stopped], timers: [] });
  expect(eventToMutation({ ...paused, timer: undefined, endAt: '2026-12-08T10:20:00Z' }, 'n').payload).toEqual({});
});

test('timerState keeps only the pause and side fields', () => {
  expect(timerState({ id: 'a', kind: 'nursing', babyId: 'b', startedAt: 'x', loggedBy: 'Tobi', pausedMs: 5, side: 'right', sideMs: { left: 1, right: 2 } }))
    .toEqual({ pausedMs: 5, side: 'right', sideMs: { left: 1, right: 2 } });
});
