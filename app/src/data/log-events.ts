/**
 * Logged events. Raw values only (ISO timestamps, ms, ml, grams, mm, enums); the UI formats them at render
 * time. Server change numbers determine sync order; local timestamps are for display only.
 */

import type { LogType } from '@/constants/log-types';

export type Side = 'left' | 'right';
export type MilkKind = 'formula' | 'breast' | 'mixed';
export type NappyKind = 'wet' | 'dirty' | 'both';
export type PumpSide = Side | 'both';
export type SolidsAmount = 'taste' | 'some' | 'lots';
export type SolidsReaction = 'loved' | 'unsure' | 'disliked';
export type ActivityKind = 'bath' | 'tummy' | 'play' | 'outdoors' | 'reading';

export type LogEvent = {
  id: string;
  babyId: string;
  type: LogType;
  /** When it happened (sleep/nursing/pumping/activity: when it started). */
  startAt: string;
  /** Sleep, nursing, pumping and activities: when it ended. */
  endAt?: string;
  note?: string;
  bottle?: { amountMl: number; milk: MilkKind };
  nursing?: { leftMs: number; rightMs: number; lastSide: Side };
  pumping?: { side: PumpSide; amountMl: number };
  nappy?: { kind: NappyKind };
  solids?: { foods: string[]; amount: SolidsAmount; reaction: SolidsReaction };
  medicine?: { name: string; dose?: string };
  growth?: { weightG?: number; lengthMm?: number; headMm?: number };
  activity?: { kind: ActivityKind };
  /** Set while the session is still running (no `endAt` yet). Synced like any other payload, so partners see it. */
  timer?: TimerState;
  /** Display name of whoever logged it. */
  loggedBy: string;
  pendingSync: boolean;
  deletedAt?: string;
  changeNumber?: number;
  createdAt: string;
  updatedAt: string;
};

/** Pause and side state of a running session, stored on its event. */
export type TimerState = {
  /** Set while paused. */
  pausedAt?: string;
  /** Total time spent paused before `pausedAt`. */
  pausedMs: number;
  side?: Side;
  sideStartedAt?: string;
  sideMs?: Record<Side, number>;
};

export type TimerKind = 'sleep' | 'nursing' | 'pumping';

/**
 * A live session (sleep, nursing or pumping), at most one shown per baby. It is an event with a `timer`
 * payload and no `endAt`, so it syncs to every phone on the baby and anyone who can log can stop it.
 */
export type RunningTimer = {
  /** The event this timer will become when it stops. */
  id: string;
  kind: TimerKind;
  babyId: string;
  startedAt: string;
  /** Who started it. */
  loggedBy: string;
  /** Set while paused. */
  pausedAt?: string;
  /** Total time spent paused before `pausedAt`. */
  pausedMs: number;
  /** Nursing: the side running now and time banked per side. */
  side?: Side;
  sideStartedAt?: string;
  sideMs?: Record<Side, number>;
};

const TIMER_KINDS: readonly string[] = ['sleep', 'nursing', 'pumping'];

export function isRunningTimer(event: LogEvent): boolean {
  return Boolean(event.timer) && !event.endAt && !event.deletedAt && TIMER_KINDS.includes(event.type);
}

export function eventToTimer(event: LogEvent): RunningTimer {
  const state = event.timer ?? { pausedMs: 0 };
  return { ...state, id: event.id, kind: event.type as TimerKind, babyId: event.babyId, startedAt: event.startAt, loggedBy: event.loggedBy };
}

export function timerState(timer: RunningTimer): TimerState {
  const { pausedAt, pausedMs, side, sideStartedAt, sideMs } = timer;
  return { pausedMs, ...(pausedAt ? { pausedAt } : {}), ...(side ? { side } : {}), ...(sideStartedAt ? { sideStartedAt } : {}), ...(sideMs ? { sideMs } : {}) };
}

/**
 * Splits stored events into finished entries and one running timer per baby. If two phones started a
 * timer for the same baby while offline, the newest is shown; the other appears once it is stopped.
 */
export function splitRunning(events: LogEvent[]): { entries: LogEvent[]; timers: RunningTimer[] } {
  const entries: LogEvent[] = [];
  const latest = new Map<string, LogEvent>();
  for (const event of events) {
    if (!isRunningTimer(event)) { entries.push(event); continue; }
    const current = latest.get(event.babyId);
    if (!current || Date.parse(event.startAt) > Date.parse(current.startAt)) latest.set(event.babyId, event);
  }
  return { entries, timers: [...latest.values()].map(eventToTimer) };
}

export function timerElapsedMs(timer: RunningTimer, now: number): number {
  const end = timer.pausedAt ? Date.parse(timer.pausedAt) : now;
  return Math.max(0, end - Date.parse(timer.startedAt) - timer.pausedMs);
}

/** Nursing time per side, including the side that is running now. */
export function timerSideMs(timer: RunningTimer, now: number): Record<Side, number> {
  const banked = timer.sideMs ?? { left: 0, right: 0 };
  if (!timer.side || !timer.sideStartedAt || timer.pausedAt) return banked;
  return { ...banked, [timer.side]: banked[timer.side] + Math.max(0, now - Date.parse(timer.sideStartedAt)) };
}

export function durationMs(event: LogEvent): number | null {
  return event.endAt ? Math.max(0, Date.parse(event.endAt) - Date.parse(event.startAt)) : null;
}
