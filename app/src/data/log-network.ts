import { AppState } from 'react-native';

import { acknowledge, discardRejected, forgetBaby, getCursor, knownBabies, loadLocal, mergePage, pendingMutations } from '@/data/log-database';
import type { EventSnapshot } from '@/data/log-sync';
import { ApiError } from '@/lib/api';
import { authedRequest } from '@/lib/auth/tokens';

const inFlight = new Map<string, Promise<boolean>>();

export function syncLogs(account: string, onChange: (state: Awaited<ReturnType<typeof loadLocal>>) => void): Promise<boolean> {
  const current = inFlight.get(account);
  if (current) return current.then(() => syncLogs(account, onChange));
  const task = performSync(account, onChange).finally(() => { if (inFlight.get(account) === task) inFlight.delete(account); });
  inFlight.set(account, task);
  return task;
}

async function performSync(account: string, onChange: (state: Awaited<ReturnType<typeof loadLocal>>) => void) {
  // The server's list is the truth for which babies this account is still on; logs for any other
  // baby on this phone (removed from it, left it, or it was deleted) are forgotten.
  let onServer: Set<string>;
  try {
    const response = await authedRequest<{ data: { id: string }[] }>('/v1/babies');
    onServer = new Set(response.data.map((baby) => baby.id));
  } catch { return false; }
  for (const babyId of await knownBabies(account)) {
    if (!onServer.has(babyId)) await forgetBaby(account, babyId);
  }

  for (const mutation of await pendingMutations(account)) {
    if (!onServer.has(mutation.baby_id)) {
      await forgetBaby(account, mutation.baby_id);
      onChange(await loadLocal(account));
      continue;
    }
    try {
      const { data: snapshot } = await authedRequest<{ data: EventSnapshot }>(`/v1/babies/${encodeURIComponent(mutation.baby_id)}/events/${encodeURIComponent(mutation.event_id)}`, { method: 'PUT', body: JSON.parse(mutation.body) });
      await acknowledge(account, mutation.mutation_id, snapshot);
      onChange(await loadLocal(account));
    } catch (error) {
      // Made a viewer: this account can't log for the baby any more, so drop the change rather than retry forever.
      if (error instanceof ApiError && error.status === 403) {
        await discardRejected(account, mutation);
        onChange(await loadLocal(account));
        continue;
      }
      return false;
    }
  }

  for (const babyId of onServer) {
    let cursor = await getCursor(account, babyId);
    for (;;) {
      try {
        const page = await authedRequest<{ data: EventSnapshot[]; next_cursor: number; has_more: boolean }>(`/v1/babies/${encodeURIComponent(babyId)}/events?after=${cursor}&limit=100`);
        await mergePage(account, babyId, page.data, page.next_cursor);
        onChange(await loadLocal(account));
        if (!page.has_more || page.next_cursor <= cursor) break;
        cursor = page.next_cursor;
      } catch { return false; }
    }
  }
  return true;
}

export function onSyncForeground(callback: () => void) {
  const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') callback(); });
  return () => subscription.remove();
}
