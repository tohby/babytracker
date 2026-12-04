import type { FeatureTone } from '@/constants/tones';
import type { Baby } from '@/lib/onboarding/endpoints';

const TONES = ['feed', 'sleep', 'nappy', 'care'] as const satisfies readonly FeatureTone[];

/** A stable avatar colour per baby: by their place in the family list, so it matches the child switcher. */
export function babyTone(baby: Baby, babies: readonly Baby[]): FeatureTone {
  const index = Math.max(0, babies.findIndex((item) => item.id === baby.id));
  return TONES[index % TONES.length];
}

export const babyInitial = (baby: Pick<Baby, 'name'>) => baby.name.slice(0, 1).toUpperCase();
