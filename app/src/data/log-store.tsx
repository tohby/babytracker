import { randomUUID } from 'expo-crypto';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { loadLocal, migrateLegacy, saveLocalEventSync } from '@/data/log-database';
import { splitRunning, timerSideMs, timerState, type LogEvent, type RunningTimer, type Side, type TimerKind } from '@/data/log-events';
import { onSyncForeground, syncLogs } from '@/data/log-network';

type Stored = { events: LogEvent[] };

export type NewEvent = Omit<LogEvent, 'id' | 'pendingSync' | 'createdAt' | 'updatedAt'>;

type LogStore = {
  ready: boolean;
  lastSyncSucceeded: boolean;
  /** Finished entries; running timers are in `timers`. */
  events: LogEvent[];
  /** Running timers, at most one per baby (twins can nap on separate timers), including ones a partner started. */
  timers: RunningTimer[];
  add: (event: NewEvent) => LogEvent;
  update: (id: string, patch: Partial<NewEvent>) => void;
  /** Removes the event and returns a function that puts it back (the toast's Undo). */
  remove: (id: string) => () => void;
  startTimer: (kind: TimerKind, babyId: string, opts?: { startedAt?: string; side?: Side }) => void;
  pauseTimer: (babyId: string) => void;
  resumeTimer: (babyId: string) => void;
  switchSide: (babyId: string, side: Side) => void;
  /** Ends this baby's timer and saves the event it describes. */
  stopTimer: (babyId: string, extra?: Partial<NewEvent>) => LogEvent | null;
  discardTimer: (babyId: string) => void;
};

const Ctx = createContext<LogStore | null>(null);

const newId = randomUUID;

/**
 * Local-first log backed by account-scoped SQLite rows and an outbox. A running timer is an event with a
 * `timer` payload and no end, so it syncs like any entry: a partner sees it and either of you can stop it.
 */
export function LogStoreProvider({ children, loggedBy, account }: { children: ReactNode; loggedBy: string; account: string | null }) {
  const [state, setState] = useState<Stored>({ events: [] });
  const [ready, setReady] = useState(false);
  const [lastSyncSucceeded, setLastSyncSucceeded] = useState(false);
  const activeAccount = useRef(account);
  const stateRef = useRef(state);
  useEffect(() => { activeAccount.current = account; stateRef.current = state; }, [account, state]);
  useEffect(() => () => { activeAccount.current = null; }, []);

  useEffect(() => {
    if (!account) return;
    let cancelled = false;
    (async () => {
      await migrateLegacy(account);
      const local = await loadLocal(account);
      if (cancelled) return;
      stateRef.current = local;
      setState(local);
      setReady(true);
    })().catch((error) => { if (!cancelled) console.error('Log storage unavailable', error); });
    return () => { cancelled = true; };
  }, [account]);

  const sync = useCallback(() => {
    if (!account) return;
    syncLogs(account, (next) => { if (activeAccount.current === account) { stateRef.current = next; setState(next); } })
      .then((success) => { if (activeAccount.current === account) setLastSyncSucceeded(success); }).catch(() => {});
  }, [account]);

  useEffect(() => {
    if (!ready || !account) return;
    const unsubscribe = onSyncForeground(sync);
    const interval = setInterval(sync, 30_000);
    sync();
    return () => { unsubscribe(); clearInterval(interval); };
  }, [ready, account, sync]);

  /** Saves one event locally (replacing any with the same id, or dropping it when deleted) and syncs. */
  const commit = useCallback((event: LogEvent) => {
    if (!account || !ready) throw new Error('Log storage is not ready');
    saveLocalEventSync(account, event);
    const apply = (events: LogEvent[]) => [...events.filter((item) => item.id !== event.id), ...(event.deletedAt ? [] : [event])];
    stateRef.current = { events: apply(stateRef.current.events) };
    setState((current) => ({ events: apply(current.events) }));
    setLastSyncSucceeded(false);
    sync();
    return event;
  }, [account, ready, sync]);

  const add = useCallback((input: NewEvent) => {
    const now = new Date().toISOString();
    return commit({ ...input, loggedBy: input.loggedBy || loggedBy, id: newId(), pendingSync: true, createdAt: now, updatedAt: now });
  }, [commit, loggedBy]);

  const update = useCallback((id: string, patch: Partial<NewEvent>) => {
    const original = stateRef.current.events.find((event) => event.id === id);
    if (!original || !account || !ready) return;
    commit({ ...original, ...patch, pendingSync: true, updatedAt: new Date().toISOString() });
  }, [commit, account, ready]);

  const remove = useCallback((id: string) => {
    const removed = stateRef.current.events.find((event) => event.id === id);
    if (!removed || !account || !ready) return () => {};
    commit({ ...removed, deletedAt: new Date().toISOString(), pendingSync: true });
    return () => { commit({ ...removed, deletedAt: undefined, pendingSync: true, updatedAt: new Date().toISOString() }); };
  }, [commit, account, ready]);

  const timerOf = (babyId: string) => splitRunning(stateRef.current.events).timers.find((item) => item.babyId === babyId) ?? null;

  /** Saves a timer's new pause or side state onto its event. */
  const saveTimer = useCallback((timer: RunningTimer) => {
    const event = stateRef.current.events.find((item) => item.id === timer.id);
    if (!event || !account || !ready) return;
    commit({ ...event, timer: timerState(timer), pendingSync: true, updatedAt: new Date().toISOString() });
  }, [commit, account, ready]);

  const startTimer = useCallback<LogStore['startTimer']>((kind, babyId, opts) => {
    if (!account || !ready) return;
    // One timer per baby: starting again replaces the one that was running.
    const previous = timerOf(babyId);
    if (previous) remove(previous.id);
    const startAt = opts?.startedAt ?? new Date().toISOString();
    const now = new Date().toISOString();
    commit({
      id: newId(), babyId, type: kind, startAt, loggedBy, pendingSync: true, createdAt: now, updatedAt: now,
      timer: { pausedMs: 0, ...(kind === 'nursing' ? { ...(opts?.side ? { side: opts.side, sideStartedAt: startAt } : {}), sideMs: { left: 0, right: 0 } } : {}) },
    });
  }, [commit, remove, account, ready, loggedBy]);

  const pauseTimer = useCallback((babyId: string) => {
    const timer = timerOf(babyId);
    if (!timer || timer.pausedAt) return;
    const now = Date.now();
    const sideMs = timer.kind === 'nursing' ? timerSideMs(timer, now) : timer.sideMs;
    saveTimer({ ...timer, pausedAt: new Date(now).toISOString(), sideMs, sideStartedAt: undefined });
  }, [saveTimer]);

  const resumeTimer = useCallback((babyId: string) => {
    const timer = timerOf(babyId);
    if (!timer?.pausedAt) return;
    const now = Date.now();
    saveTimer({
      ...timer,
      pausedAt: undefined,
      pausedMs: timer.pausedMs + (now - Date.parse(timer.pausedAt)),
      sideStartedAt: timer.side ? new Date(now).toISOString() : undefined,
    });
  }, [saveTimer]);

  const switchSide = useCallback((babyId: string, side: Side) => {
    const timer = timerOf(babyId);
    if (!timer || timer.kind !== 'nursing') return;
    const now = Date.now();
    const sideMs = timerSideMs(timer, now);
    saveTimer({ ...timer, side, sideMs, sideStartedAt: timer.pausedAt ? undefined : new Date(now).toISOString() });
  }, [saveTimer]);

  const stopTimer = useCallback((babyId: string, extra?: Partial<NewEvent>) => {
    const timer = timerOf(babyId);
    const event = timer && stateRef.current.events.find((item) => item.id === timer.id);
    if (!timer || !event) return null;
    if (!account || !ready) throw new Error('Log storage is not ready');
    const now = Date.now();
    const sides = timerSideMs(timer, now);
    // The timer's event becomes the finished entry, so a partner's phone swaps its timer for the entry.
    return commit({
      ...event,
      timer: undefined,
      endAt: new Date(timer.pausedAt ? Date.parse(timer.pausedAt) : now).toISOString(),
      ...(timer.kind === 'nursing' ? { nursing: { leftMs: sides.left, rightMs: sides.right, lastSide: timer.side ?? 'left' } } : {}),
      ...extra,
      pendingSync: true,
      updatedAt: new Date().toISOString(),
    });
  }, [commit, account, ready]);

  const discardTimer = useCallback((babyId: string) => {
    const timer = timerOf(babyId);
    if (timer) remove(timer.id);
  }, [remove]);

  const { entries, timers } = useMemo(() => splitRunning(state.events), [state.events]);

  const value = useMemo<LogStore>(
    () => ({ ready, lastSyncSucceeded, events: entries, timers, add, update, remove, startTimer, pauseTimer, resumeTimer, switchSide, stopTimer, discardTimer }),
    [ready, lastSyncSucceeded, entries, timers, add, update, remove, startTimer, pauseTimer, resumeTimer, switchSide, stopTimer, discardTimer],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLogStore(): LogStore {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLogStore must be used inside LogStoreProvider');
  return v;
}

/** This baby's events, newest first. */
export function useBabyEvents(babyId: string | undefined): LogEvent[] {
  const { events } = useLogStore();
  return useMemo(
    () => (babyId ? events.filter((e) => e.babyId === babyId).sort((a, b) => Date.parse(b.startAt) - Date.parse(a.startAt)) : []),
    [events, babyId],
  );
}

/** One baby's running timer and the actions on it (Today, the timer screens). */
export function useBabyTimer(babyId: string | undefined) {
  const { timers, pauseTimer, resumeTimer, switchSide, stopTimer, discardTimer } = useLogStore();
  return useMemo(() => {
    const id = babyId ?? '';
    return {
      timer: babyId ? timers.find((item) => item.babyId === babyId) ?? null : null,
      pause: () => pauseTimer(id),
      resume: () => resumeTimer(id),
      switchSide: (side: Side) => switchSide(id, side),
      stop: (extra?: Partial<NewEvent>) => (babyId ? stopTimer(id, extra) : null),
      discard: () => discardTimer(id),
    };
  }, [babyId, timers, pauseTimer, resumeTimer, switchSide, stopTimer, discardTimer]);
}
