import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { NapSlot } from '@/components/tracking/nap-slot';
import { SinceLastTile } from '@/components/tracking/since-last-tile';
import { Text } from '@/components/ui/text';
import type { LogEvent } from '@/data/log-events';
import { useLogStore } from '@/data/log-store';
import { elapsedMs, formatDuration, formatList, formatNumber } from '@/lib/format';
import { twinsSinceLast } from '@/lib/log-summary';
import type { Baby } from '@/lib/onboarding/endpoints';

/**
 * Figma M4-14 "Home · twins": each twin's nap (next-nap card or running timer), then "Since last · both" with the
 * longest time since a feed and today's naps, each with a per-twin breakdown. Shown in the switcher's "Both" mode.
 */
export function TwinsToday({ twins, now }: { twins: Baby[]; now: number }) {
  const { t } = useTranslation('home');
  const { events } = useLogStore();
  const byBaby = useMemo(() => {
    const map: Record<string, LogEvent[]> = {};
    for (const twin of twins) map[twin.id] = [];
    for (const event of events) map[event.babyId]?.push(event);
    for (const list of Object.values(map)) list.sort((a, b) => Date.parse(b.startAt) - Date.parse(a.startAt));
    return map;
  }, [events, twins]);
  const summary = twinsSinceLast(twins, byBaby, now);

  const feedValue = summary.oldestFeedAt === null ? t('tiles.empty') : formatDuration(elapsedMs(summary.oldestFeedAt, now));
  const feedDetail = formatList(twins.map((twin) => {
    const at = summary.lastFeedAt[twin.id];
    return t('twins.perBaby', { name: twin.name, value: at === null ? t('tiles.empty') : formatDuration(elapsedMs(at, now)) });
  }));
  const napsDetail = formatList(twins.map((twin) => t('twins.perBaby', { name: twin.name, value: formatNumber(summary.naps[twin.id] ?? 0) })));

  return (
    <>
      {twins.map((twin) => (
        <NapSlot key={twin.id} baby={twin} events={byBaby[twin.id] ?? []} now={now} label={twin.name} />
      ))}
      <View className="gap-md">
        <Text variant="heading" accessibilityRole="header">
          {t('twins.sinceLast')}
        </Text>
        <View className="flex-row gap-md">
          <SinceLastTile
            tone="feed"
            label={t('twins.lastFeed')}
            value={feedValue}
            detail={summary.oldestFeedAt === null ? t('twins.noFeeds') : feedDetail}
            accessibilityLabel={t('twins.tileA11y', { label: t('twins.lastFeed'), value: feedValue, detail: feedDetail })}
            onPress={() => router.push('/log/feed')}
          />
          <SinceLastTile
            tone="sleep"
            label={t('twins.napsToday')}
            value={formatNumber(summary.totalNaps)}
            detail={napsDetail}
            accessibilityLabel={t('twins.tileA11y', { label: t('twins.napsToday'), value: formatNumber(summary.totalNaps), detail: napsDetail })}
            onPress={() => router.push('/log/nap')}
          />
        </View>
      </View>
    </>
  );
}
