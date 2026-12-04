import { router } from 'expo-router';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { NextNapCard } from '@/components/tracking/next-nap-card';
import { TimerCard } from '@/components/tracking/timer-card';
import { Text } from '@/components/ui/text';
import { timerElapsedMs, type LogEvent } from '@/data/log-events';
import { useBabyTimer } from '@/data/log-store';
import { useNapPrediction } from '@/hooks/use-nap-prediction';
import { formatDuration, formatTime, formatTimer } from '@/lib/format';
import type { Baby } from '@/lib/onboarding/endpoints';

/**
 * Today's sleep slot for one baby: the running sleep timer if they're napping, otherwise the next-nap card
 * (too young, learning or predicted). `label` names the baby above it when twins are shown together (M4-14).
 */
export function NapSlot({ baby, events, now, label }: { baby: Baby | null; events: LogEvent[]; now: number; label?: string }) {
  const { t } = useTranslation('home');
  const prediction = useNapPrediction(events, baby, now);
  const { timer, pause, resume, stop } = useBabyTimer(baby?.id);
  const name = baby?.name ?? '';
  const sleeping = timer?.kind === 'sleep' ? timer : null;

  const card = (() => {
    if (sleeping) {
      return (
        <TimerCard
          kind="sleep"
          paused={!!sleeping.pausedAt}
          title={t('v2.nap.title', { name })}
          started={t('v2.nap.started', { time: formatTime(sleeping.startedAt) })}
          elapsed={formatTimer(timerElapsedMs(sleeping, now))}
          elapsedLabel={formatDuration(timerElapsedMs(sleeping, now), 'long')}
          onPauseResume={sleeping.pausedAt ? resume : pause}
          onStop={() => {
            const saved = stop();
            if (saved) router.push({ pathname: '/log/saved', params: { id: saved.id } });
          }}
        />
      );
    }
    if (prediction.state === 'too-young') {
      return <NextNapCard state="too-young" chip={t('v2.nextNap.tooYoungChip')} title={t('v2.nextNap.tooYoungTitle')} body={t('v2.nextNap.tooYoungBody')} accessibilityLabel={t('v2.nextNap.tooYoungTitle')} onPress={() => router.push('/next-nap')} />;
    }
    if (prediction.state === 'learning') {
      const left = prediction.napsNeeded - prediction.napsLogged;
      return (
        <NextNapCard
          state="learning"
          chip={t('v2.nextNap.learningChip')}
          title={t('v2.nextNap.learningTitle', { name })}
          body={t('v2.nextNap.learningBody', { count: left })}
          progress={prediction.napsLogged / prediction.napsNeeded}
          progressLabel={t('v2.nextNap.learningProgress', { logged: prediction.napsLogged, needed: prediction.napsNeeded })}
          accessibilityLabel={t('v2.nextNap.learningTitle', { name })}
          onPress={() => router.push('/next-nap')}
        />
      );
    }
    const until = prediction.windowStart - now;
    const age = prediction.basis === 'age' && !events.some((e) => e.type === 'sleep');
    return (
      <NextNapCard
        state="predicted"
        countdown={age ? t('v2.nextNap.basedOnAge') : until > 60_000 ? t('v2.nextNap.countdown', { duration: formatDuration(until, 'short') }) : t('v2.nextNap.now')}
        time={formatTime(prediction.windowStart)}
        window={age ? t('v2.nextNap.personalise') : t('v2.nextNap.window', { time: formatTime(prediction.windowEnd) })}
        accessibilityLabel={t('v2.nextNap.a11y', { time: formatTime(prediction.windowStart) })}
        onPress={() => router.push('/next-nap')}
      />
    );
  })();

  if (!label) return card;
  return (
    <View className="gap-sm">
      <Text variant="label-large" tone="secondary">
        {label}
      </Text>
      {card}
    </View>
  );
}
