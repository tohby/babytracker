import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { useBabies } from '@/hooks/use-babies';
import type { Baby } from '@/lib/onboarding/endpoints';
import { bothSelection, resolveSelection } from '@/lib/twins';

const KEY = 'nappa.currentBaby';
let selected: string | null = null;
const listeners = new Set<() => void>();
AsyncStorage.getItem(KEY)
  .then((v) => {
    selected = v;
    listeners.forEach((l) => l());
  })
  .catch(() => {});

function select(value: string) {
  selected = value;
  AsyncStorage.setItem(KEY, value).catch(() => {});
  listeners.forEach((l) => l());
}

/** Remember which baby the app shows (Figma G09 Child switcher). */
export function selectBaby(id: string) {
  select(id);
}

/** Show twins together (switcher "Both"): Today shows each of them, and logs default to both. */
export function selectTwins(group: string) {
  select(bothSelection(group));
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/**
 * The baby the app is showing: the one picked in the child switcher, else the first.
 * `twins` lists the baby's twin group (empty for a single baby); `showingBoth` is the switcher's "Both" mode,
 * where `baby` is the first twin so single-baby screens keep working.
 */
export function useCurrentBaby(): { baby: Baby | null; babies: Baby[]; twins: Baby[]; showingBoth: boolean; loading: boolean; failed: boolean } {
  const { babies, loading, failed } = useBabies();
  const id = useSyncExternalStore(subscribe, () => selected);
  const list = babies ?? [];
  return { ...resolveSelection(id, list), babies: list, loading, failed };
}
