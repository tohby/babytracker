import type { Baby } from '@/lib/onboarding/endpoints';

/**
 * Twins (or triplets): babies that share a `twin_group`. Returns the group in the API's order when this
 * account can see at least two of them, otherwise an empty list (a single baby, or a twin shared alone).
 */
export function twinsOf(baby: Baby | null | undefined, babies: readonly Baby[]): Baby[] {
  if (!baby?.twin_group) return [];
  const group = babies.filter((item) => item.twin_group === baby.twin_group);
  return group.length >= 2 ? group : [];
}

/** "both:<group>" in the child switcher means showing the twins together. */
const BOTH_PREFIX = 'both:';

export const bothSelection = (group: string) => `${BOTH_PREFIX}${group}`;

/** The twin group a switcher selection shows together, or null for a single baby. */
export function selectedGroup(selection: string | null): string | null {
  return selection?.startsWith(BOTH_PREFIX) ? selection.slice(BOTH_PREFIX.length) : null;
}

/** Resolves the switcher selection to the baby shown and, in "Both" mode, the twins shown with it. */
export function resolveSelection(selection: string | null, babies: readonly Baby[]): { baby: Baby | null; twins: Baby[]; showingBoth: boolean } {
  const group = selectedGroup(selection);
  if (group) {
    const together = babies.filter((item) => item.twin_group === group);
    if (together.length >= 2) return { baby: together[0], twins: together, showingBoth: true };
  }
  const baby = babies.find((item) => item.id === selection) ?? babies[0] ?? null;
  return { baby, twins: twinsOf(baby, babies), showingBoth: false };
}
