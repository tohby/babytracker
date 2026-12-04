import { router, type Href } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { IconButton } from '@/components/ui/icon-button';
import { IconTile } from '@/components/ui/icon-tile';
import { Text } from '@/components/ui/text';
import { timerElapsedMs, type RunningTimer } from '@/data/log-events';
import { useLogStore } from '@/data/log-store';
import { useCurrentBaby } from '@/hooks/use-current-baby';
import { useNow } from '@/hooks/use-now';
import { formatTimer } from '@/lib/format';

/** Route of the full timer screen for this timer's kind and baby. */
export function timerRoute(timer: Pick<RunningTimer, 'kind' | 'babyId'>): Href {
  const pathname = timer.kind === 'sleep' ? '/log/sleep-timer' : timer.kind === 'nursing' ? '/log/nursing' : '/log/pumping-timer';
  return { pathname, params: { baby: timer.babyId } };
}

/**
 * Label + elapsed time for the running timer to show on every tab, ticking every second: the shown baby's if
 * they have one, else the oldest. With twins on separate timers, the label says how many more are running.
 */
export function useRunningTimer() {
  const { t } = useTranslation('log');
  const { timers } = useLogStore();
  const { baby: shown, babies, twins } = useCurrentBaby();
  const now = useNow(1000);
  if (timers.length === 0) return null;
  const timer = timers.find((item) => item.babyId === shown?.id)
    ?? [...timers].sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt))[0];
  const name = babies.find((item) => item.id === timer.babyId)?.name ?? '';
  // Name the baby when it could be another one: more than one baby, or twins.
  const named = babies.length > 1 || twins.length > 1;
  const base =
    timer.kind === 'sleep'
      ? t('timer.accessorySleep', { name })
      : timer.kind === 'nursing'
        ? named
          ? t(timer.side === 'right' ? 'timer.accessoryNursingRightFor' : 'timer.accessoryNursingLeftFor', { name })
          : t(timer.side === 'right' ? 'timer.accessoryNursingRight' : 'timer.accessoryNursingLeft')
        : named
          ? t('timer.accessoryPumpingFor', { name })
          : t('timer.accessoryPumping');
  const label = timers.length > 1 ? t('timer.accessoryMore', { label: base, count: timers.length - 1 }) : base;
  return { timer, label, elapsed: formatTimer(timerElapsedMs(timer, now)) };
}

/**
 * Figma `iOS/Tab bar accessory`: the running timer on every tab (iOS 26 bottom accessory, like a mini player).
 * The system draws the glass capsule, so this is content only (one glass layer, never stacked).
 * Tap opens the timer; the button stops and saves.
 */
export function TimerAccessory() {
  const { t } = useTranslation('log');
  const running = useRunningTimer();
  const { stopTimer } = useLogStore();
  if (!running) return null;
  const { timer, label, elapsed } = running;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('timer.openRunning', { label, elapsed })}
      onPress={() => router.push(timerRoute(timer))}
      className="h-[52px] flex-row items-center gap-md pe-[6px] ps-sm">
      <IconTile px={36} icon={timer.kind === 'sleep' ? 'moon' : timer.kind === 'nursing' ? 'log-nursing' : 'log-pump'} tone={timer.kind === 'sleep' ? 'sleep' : 'feed'} />
      <View className="flex-1">
        <Text variant="label-small" tone="secondary" numberOfLines={1}>
          {label}
        </Text>
        <Text variant="subheading" tabular>
          {elapsed}
        </Text>
      </View>
      <IconButton icon="close" variant="primary" size="small" label={t('timer.stopAndSave')} onPress={() => stopTimer(timer.babyId)} />
    </Pressable>
  );
}
