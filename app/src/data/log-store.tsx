import { randomUUID } from 'expo-crypto';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { loadLocal, migrateLegacy, saveLocalEventSync, saveLocalTimerSync } from '@/data/log-database';
import { timerSideMs, type LogEvent, type RunningTimer, type Side } from '@/data/log-events';
import { onSyncForeground, syncLogs } from '@/data/log-network';

type Stored = { events: LogEvent[]; timers: RunningTimer[] };

export type NewEvent = Omit<LogEvent, 'id' | 'pendingSync' | 'createdAt' | 'updatedAt'>;

type LogStore = {
  ready: boolean;
  lastSyncSucceeded: boolean;
  events: LogEvent[];
  /** Running timers, at most one per baby (twins can nap on separate timers). */
  timers: RunningTimer[];
  add: (event: NewEvent) => LogEvent;
  update: (id: string, patch: Partial<NewEvent>) => void;
  /** Removes the event and returns a function that puts it back (the toast's Undo). */
  remove: (id: string) => () => void;
  startTimer: (kind: RunningTimer['kind'], babyId: string, opts?: { startedAt?: string; side?: Side }) => void;
  pauseTimer: (babyId: string) => void;
  resumeTimer: (babyId: string) => void;
  switchSide: (babyId: string, side: Side) => void;
  /** Ends this baby's timer and saves the event it describes. */
  stopTimer: (babyId: string, extra?: Partial<NewEvent>) => LogEvent | null;
  discardTimer: (babyId: string) => void;
};

const Ctx = createContext<LogStore | null>(null);

const newId = randomUUID;

/** Local-first log backed by account-scoped SQLite rows and an outbox. */
export function LogStoreProvider({ children, loggedBy, account }: { children: ReactNode; loggedBy: string; account: string | null }) {
  const [state, setState] = useState<Stored>({ events: [], timers: [] });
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

  useEffect(() => {
    if (!ready || !account) return;
    const refresh = () => { syncLogs(account, (next) => { if (activeAccount.current === account) { stateRef.current = next; setState(next); } })
      .then((success) => { if (activeAccount.current === account) setLastSyncSucceeded(success); }).catch(() => {}); };
    const unsubscribe = onSyncForeground(refresh);
    const interval = setInterval(refresh, 30_000);
    refresh();
    return () => { unsubscribe(); clearInterval(interval); };
  }, [ready, account]);

  /** Replaces (or with `null` clears) one baby's running timer. */
  const persistTimer = useCallback((babyId: string, timer: RunningTimer | null) => {
    if (!account || !ready) return;
    saveLocalTimerSync(account, babyId, timer);
    const replace = (timers: RunningTimer[]) => [...timers.filter((item) => item.babyId !== babyId), ...(timer ? [timer] : [])];
    stateRef.current = { ...stateRef.current, timers: replace(stateRef.current.timers) };
    setState((current) => ({ ...current, timers: replace(current.timers) }));
  }, [account, ready]);

  const timerOf = (babyId: string) => stateRef.current.timers.find((item) => item.babyId === babyId) ?? null;

  const add = useCallback(
    (input: NewEvent) => {
      const now = new Date().toISOString();
      const event: LogEvent = { ...input, loggedBy: input.loggedBy || loggedBy, id: newId(), pendingSync: true, createdAt: now, updatedAt: now };
      if (!account || !ready) throw new Error('Log storage is not ready');
      saveLocalEventSync(account, event);
      stateRef.current = { ...stateRef.current, events: [...stateRef.current.events, event] };
      setState((s) => ({ ...s, events: [...s.events, event] }));
      setLastSyncSucceeded(false);
      syncLogs(account, (next) => { if (activeAccount.current === account) { stateRef.current = next; setState(next); } }).then((success) => { if (activeAccount.current === account) setLastSyncSucceeded(success); }).catch(() => {});
      return event;
    },
    [loggedBy, account, ready],
  );

  const update = useCallback((id: string, patch: Partial<NewEvent>) => {
    const original = stateRef.current.events.find((event) => event.id === id);
    if (!original || !account || !ready) return;
    const updated = { ...original, ...patch, pendingSync: true, updatedAt: new Date().toISOString() };
    saveLocalEventSync(account, updated);
    stateRef.current = { ...stateRef.current, events: stateRef.current.events.map((event) => event.id === id ? updated : event) };
    setState((s) => ({
      ...s,
      events: s.events.map((event) => (event.id === id ? updated : event)),
    }));
    setLastSyncSucceeded(false);
    syncLogs(account, (next) => { if (activeAccount.current === account) { stateRef.current = next; setState(next); } }).then((success) => { if (activeAccount.current === account) setLastSyncSucceeded(success); }).catch(() => {});
  }, [account, ready]);

  const remove = useCallback((id: string) => {
    const removed = stateRef.current.events.find((event) => event.id === id);
    if (!removed || !account || !ready) return () => {};
    saveLocalEventSync(account, { ...removed, deletedAt: new Date().toISOString(), pendingSync: true });
    stateRef.current = { ...stateRef.current, events: stateRef.current.events.filter((event) => event.id !== id) };
    setState((s) => ({ ...s, events: s.events.filter((event) => event.id !== id) }));
    setLastSyncSucceeded(false);
    syncLogs(account, (next) => { if (activeAccount.current === account) { stateRef.current = next; setState(next); } }).then((success) => { if (activeAccount.current === account) setLastSyncSucceeded(success); }).catch(() => {});
    return () => {
      const back = { ...removed, deletedAt: undefined, pendingSync: true, updatedAt: new Date().toISOString() };
      saveLocalEventSync(account, back);
      stateRef.current = { ...stateRef.current, events: [...stateRef.current.events.filter((event) => event.id !== id), back] };
      setState((s) => ({ ...s, events: [...s.events.filter((event) => event.id !== id), back] }));
      setLastSyncSucceeded(false);
      syncLogs(account, (next) => { if (activeAccount.current === account) { stateRef.current = next; setState(next); } }).then((success) => { if (activeAccount.current === account) setLastSyncSucceeded(success); }).catch(() => {});
    };
  }, [account, ready]);

  const startTimer = useCallback<LogStore['startTimer']>((kind, babyId, opts) => {
    const startedAt = opts?.startedAt ?? new Date().toISOString();
    persistTimer(babyId, {
        kind,
        babyId,
        startedAt,
        pausedMs: 0,
        ...(kind === 'nursing' ? { side: opts?.side, sideStartedAt: opts?.side ? startedAt : undefined, sideMs: { left: 0, right: 0 } } : {}),
    });
  }, [persistTimer]);

  const pauseTimer = useCallback((babyId: string) => {
      const timer = timerOf(babyId);
      if (!timer || timer.pausedAt) return;
      const now = Date.now();
      const sideMs = timer.kind === 'nursing' ? timerSideMs(timer, now) : timer.sideMs;
      persistTimer(babyId, { ...timer, pausedAt: new Date(now).toISOString(), sideMs, sideStartedAt: undefined });
  }, [persistTimer]);

  const resumeTimer = useCallback((babyId: string) => {
      const timer = timerOf(babyId);
      if (!timer?.pausedAt) return;
      const now = Date.now();
      persistTimer(babyId, {
          ...timer,
          pausedAt: undefined,
          pausedMs: timer.pausedMs + (now - Date.parse(timer.pausedAt)),
          sideStartedAt: timer.side ? new Date(now).toISOString() : undefined,
      });
  }, [persistTimer]);

  const switchSide = useCallback((babyId: string, side: Side) => {
      const timer = timerOf(babyId);
      if (!timer || timer.kind !== 'nursing') return;
      const now = Date.now();
      const sideMs = timerSideMs(timer, now);
      persistTimer(babyId, { ...timer, side, sideMs, sideStartedAt: timer.pausedAt ? undefined : new Date(now).toISOString() });
  }, [persistTimer]);

  const stopTimer = useCallback(
    (babyId: string, extra?: Partial<NewEvent>) => {
      const timer = timerOf(babyId);
      if (!timer) return null;
      const now = Date.now();
      const sides = timerSideMs(timer, now);
      const base: NewEvent = {
        babyId: timer.babyId,
        type: timer.kind === 'sleep' ? 'sleep' : timer.kind,
        startAt: timer.startedAt,
        endAt: new Date(timer.pausedAt ? Date.parse(timer.pausedAt) : now).toISOString(),
        loggedBy,
        ...(timer.kind === 'nursing' ? { nursing: { leftMs: sides.left, rightMs: sides.right, lastSide: timer.side ?? 'left' } } : {}),
        ...extra,
      };
      if (!account || !ready) throw new Error('Log storage is not ready');
      const createdAt = new Date().toISOString();
      const event: LogEvent = { ...base, id: newId(), pendingSync: true, createdAt, updatedAt: createdAt };
      saveLocalEventSync(account, event, babyId);
      const others = (timers: RunningTimer[]) => timers.filter((item) => item.babyId !== babyId);
      stateRef.current = { ...stateRef.current, events: [...stateRef.current.events, event], timers: others(stateRef.current.timers) };
      setState((current) => ({ ...current, events: [...current.events, event], timers: others(current.timers) }));
      setLastSyncSucceeded(false);
      syncLogs(account, (next) => { if (activeAccount.current === account) { stateRef.current = next; setState(next); } }).then((success) => { if (activeAccount.current === account) setLastSyncSucceeded(success); }).catch(() => {});
      return event;
    },
    [account, ready, loggedBy],
  );

  const discardTimer = useCallback((babyId: string) => persistTimer(babyId, null), [persistTimer]);

  const value = useMemo<LogStore>(
    () => ({ ready, lastSyncSucceeded, events: state.events, timers: state.timers, add, update, remove, startTimer, pauseTimer, resumeTimer, switchSide, stopTimer, discardTimer }),
    [ready, lastSyncSucceeded, state, add, update, remove, startTimer, pauseTimer, resumeTimer, switchSide, stopTimer, discardTimer],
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
