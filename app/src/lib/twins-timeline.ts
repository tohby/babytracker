import type { LogEvent } from '@/data/log-events';

/** A Timeline row in "Both" mode: one entry, or the same entry logged for several twins at once. */
export type TimelineRow = { key: string; event: LogEvent; events: LogEvent[]; babyIds: string[] };

// Fields that differ between the copies of one entry logged for both twins (or don't change what it says).
const PER_COPY = new Set<keyof LogEvent>(['id', 'babyId', 'pendingSync', 'changeNumber', 'createdAt', 'updatedAt']);

/** What the entry says, without who it's for: two copies logged together have the same signature. */
function signature(event: LogEvent): string {
  const fields = (Object.keys(event) as (keyof LogEvent)[]).filter((key) => !PER_COPY.has(key) && event[key] !== undefined).sort();
  return JSON.stringify(fields.map((key) => [key, event[key]]));
}

/**
 * Merges several babies' events into one list, newest first. Entries saved together for several twins
 * ("Log for: Ada and Ben") are identical apart from the baby, so they become one row naming both.
 * Each baby appears at most once per row, so two separate identical logs for one baby stay two rows.
 */
export function mergeTwinEvents(events: readonly LogEvent[], babyOrder: readonly string[] = []): TimelineRow[] {
  const sorted = [...events].sort((a, b) => Date.parse(b.startAt) - Date.parse(a.startAt) || a.id.localeCompare(b.id));
  const rows: TimelineRow[] = [];
  const open = new Map<string, TimelineRow[]>();
  for (const event of sorted) {
    const sig = signature(event);
    const candidates = open.get(sig) ?? [];
    const row = candidates.find((item) => !item.babyIds.includes(event.babyId));
    if (row) {
      row.events.push(event);
      row.babyIds.push(event.babyId);
      continue;
    }
    const created: TimelineRow = { key: event.id, event, events: [event], babyIds: [event.babyId] };
    rows.push(created);
    open.set(sig, [...candidates, created]);
  }
  // Name twins in the switcher's order ("Ada and Ben", never "Ben and Ada" on some rows).
  const rank = (id: string) => (babyOrder.includes(id) ? babyOrder.indexOf(id) : babyOrder.length);
  for (const row of rows) {
    row.babyIds.sort((a, b) => rank(a) - rank(b));
    row.events.sort((a, b) => rank(a.babyId) - rank(b.babyId));
    row.event = row.events[0];
  }
  return rows;
}
