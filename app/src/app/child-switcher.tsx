import { router } from 'expo-router';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Avatar } from '@/components/ui/avatar';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { OptionCard } from '@/components/ui/option-card';
import { selectBaby, selectTwins, useCurrentBaby } from '@/hooks/use-current-baby';
import { ageLabel } from '@/lib/age-label';
import { babyInitial, babyTone } from '@/lib/baby-tone';
import { formatList } from '@/lib/format';
import type { Baby } from '@/lib/onboarding/endpoints';

/** Twin groups this account can see whole (two or more babies), in list order. */
function twinGroups(babies: Baby[]): Baby[][] {
  const groups = new Map<string, Baby[]>();
  for (const baby of babies) {
    if (baby.twin_group) groups.set(baby.twin_group, [...(groups.get(baby.twin_group) ?? []), baby]);
  }
  return [...groups.values()].filter((group) => group.length >= 2);
}

/** V2-G09 Child switcher (`Sheet content/Child switcher`) with M4-12's "Both (twins)" and "Add a baby" rows. */
export default function ChildSwitcherSheet() {
  const { t } = useTranslation('family');
  const { baby, babies, twins, showingBoth } = useCurrentBaby();
  return (
    <BottomSheet title={t('switcher.title')} subtitle={t('switcher.subtitle')} onClose={() => router.back()}>
      {babies.map((b) => (
        <OptionCard
          key={b.id}
          leading={<Avatar initials={babyInitial(b)} tone={babyTone(b, babies)} />}
          title={b.name}
          detail={t('switcher.detail', { age: ageLabel(b.birth_date) })}
          selected={!showingBoth && b.id === baby?.id}
          onPress={() => {
            selectBaby(b.id);
            router.back();
          }}
        />
      ))}
      {twinGroups(babies).map((group) => (
        <OptionCard
          key={group[0].twin_group}
          leading={
            <View className="flex-row">
              {group.map((b, i) => (
                <View key={b.id} className={i > 0 ? '-ms-[12px]' : ''}>
                  <Avatar initials={babyInitial(b)} tone={babyTone(b, babies)} />
                </View>
              ))}
            </View>
          }
          title={t('switcher.both')}
          detail={t('switcher.bothDetail', { names: formatList(group.map((b) => b.name)) })}
          selected={showingBoth && twins[0]?.twin_group === group[0].twin_group}
          onPress={() => {
            selectTwins(group[0].twin_group!);
            router.back();
          }}
        />
      ))}
      <Button hierarchy="tertiary" size="medium" label={t('switcher.addBaby')} onPress={() => router.replace('/family/add-baby')} />
    </BottomSheet>
  );
}
