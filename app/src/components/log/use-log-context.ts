import { useMemo, useState } from 'react';

import { useBabyEvents, useLogStore } from '@/data/log-store';
import { useCurrentBaby } from '@/hooks/use-current-baby';
import { useNow } from '@/hooks/use-now';
import type { Baby } from '@/lib/onboarding/endpoints';
import { formatList } from '@/lib/format';
import { twinsOf } from '@/lib/twins';

/**
 * What every log sheet needs: the baby, their events (newest first) and "now".
 *
 * Twins: `targets` are the babies this entry is for. It starts as both in the switcher's "Both" mode (when
 * `allowBoth`), otherwise the baby shown, and the sheet's "Log for" control changes it. `baby`, `events` and
 * `name` follow the first target, for hints such as "last feed". Pass `allowBoth: false` for entries that only
 * make sense for one baby at a time (growth, medicine, nursing, pumping).
 */
export function useLogContext({ allowBoth = true, babyId: requested }: { allowBoth?: boolean; babyId?: string } = {}) {
  const { baby: shown, babies, twins: shownTwins, showingBoth } = useCurrentBaby();
  // A timer screen opened for a specific baby (the tab-bar timer, a twin's card) works on that baby.
  const opened = requested ? babies.find((item) => item.id === requested) ?? null : null;
  const focus = opened ?? shown;
  const twins = useMemo(() => (opened ? twinsOf(opened, babies) : shownTwins), [babies, opened, shownTwins]);
  const [picked, setPicked] = useState<string[] | null>(null);
  const defaults = useMemo(
    () => (showingBoth && allowBoth && !opened ? twins.map((item) => item.id) : focus ? [focus.id] : []),
    [allowBoth, showingBoth, opened, focus, twins],
  );
  const targetIds = picked ?? defaults;
  const targets = useMemo(() => {
    const pool: Baby[] = twins.length ? twins : focus ? [focus] : [];
    return targetIds.map((id) => pool.find((item) => item.id === id)).filter((item): item is Baby => !!item);
  }, [focus, targetIds, twins]);
  const baby = targets[0] ?? focus;
  const events = useBabyEvents(baby?.id);
  const now = useNow();
  const { timers } = useLogStore();
  /** A target that already has a running timer (another one can't start for them). */
  const busy = targets.find((item) => timers.some((timer) => timer.babyId === item.id)) ?? null;
  return {
    baby,
    babyId: baby?.id ?? '',
    // Sheet subtitles say who the entry is for: "For Ada and Ben" when logging both.
    name: targets.length > 1 ? formatList(targets.map((item) => item.name)) : baby?.name ?? '',
    events,
    now,
    targets,
    targetIds: targets.map((item) => item.id),
    setTargets: setPicked,
    twins,
    allowBoth,
    busy,
  };
}

export type LogContext = ReturnType<typeof useLogContext>;
