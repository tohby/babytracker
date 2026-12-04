import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { DayStrip } from '@/components/charts/day-strip';
import { LegendItem } from '@/components/charts/legend-item';
import { useLogContext } from '@/components/log/use-log-context';
import { TabScreen } from '@/components/screen';
import { TimelineEntry } from '@/components/tracking/timeline-entry';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { DateStrip } from '@/components/ui/date-strip';
import { Header } from '@/components/ui/header';
import { IconButton } from '@/components/ui/icon-button';
import { StateView } from '@/components/ui/state-view';
import { Text } from '@/components/ui/text';
import type { LogEvent } from '@/data/log-events';
import { useLogStore } from '@/data/log-store';
import { ALL_GROUPS, useTimelineFilter } from '@/data/timeline-filter';
import { useEventText } from '@/hooks/use-event-text';
import { useCurrentBaby } from '@/hooks/use-current-baby';
import { useSession } from '@/hooks/use-session';
import { babyInitial, babyTone } from '@/lib/baby-tone';
import { formatDate, formatDuration, formatList, formatNumber, formatTime } from '@/lib/format';
import { dayTotals, eventsOnDay, startOfDay } from '@/lib/log-summary';
import { mergeTwinEvents } from '@/lib/twins-timeline';

/** Sleep, feed and nappy marks for one baby's day strip. */
function stripData(dayEvents: LogEvent[], day: number, now: number) {
  return {
    dayStart: day,
    sleeps: dayEvents.filter((e) => e.type === 'sleep').map((e) => ({ start: Date.parse(e.startAt), end: e.endAt ? Date.parse(e.endAt) : now })),
    feeds: dayEvents.filter((e) => e.type === 'feed' || e.type === 'nursing').map((e) => Date.parse(e.startAt)),
    nappies: dayEvents.filter((e) => e.type === 'nappy').map((e) => Date.parse(e.startAt)),
  };
}

/**
 * V2-E01 Timeline · day, E02 empty day, E03 filter (sheet), E04 entry deleted (toast from the detail screen).
 * Twins shown together ("Both"): one merged list where each row names its baby, chips to narrow it to one
 * twin, an entry logged for both shown once, and a day strip per twin.
 */
export default function TimelineScreen() {
  const { t } = useTranslation('timeline');
  const { user } = useSession();
  const { name, events: oneBaby, now } = useLogContext();
  const { babies, twins, showingBoth } = useCurrentBaby();
  const { events: everyone } = useLogStore();
  const [picked, setOnly] = useState<string | null>(null);
  // Back to "All" if the picked twin is no longer shown together (switched baby, unlinked).
  const only = showingBoth && twins.some((item) => item.id === picked) ? picked : null;
  const focus = useMemo(() => (showingBoth ? twins.filter((item) => only === null || item.id === only) : []), [showingBoth, twins, only]);
  // Same as useBabyEvents, for every twin in view.
  const events = useMemo(() => {
    if (!showingBoth) return oneBaby;
    const ids = new Set(focus.map((item) => item.id));
    return everyone.filter((e) => ids.has(e.babyId)).sort((a, b) => Date.parse(b.startAt) - Date.parse(a.startAt));
  }, [showingBoth, focus, everyone, oneBaby]);
  const describe = useEventText(events);
  const { filter, setFilter, apply } = useTimelineFilter();
  const [day, setDay] = useState(() => startOfDay(Date.now()));
  const dayEvents = useMemo(() => eventsOnDay(events, day), [events, day]);
  const shown = useMemo(() => apply(dayEvents, user?.name ?? ''), [apply, dayEvents, user]);
  const filtered = filter.groups.length < ALL_GROUPS.length || filter.onlyMe;
  const twinIds = useMemo(() => twins.map((item) => item.id), [twins]);
  const rows = useMemo(
    () => (showingBoth ? mergeTwinEvents(shown, twinIds) : shown.map((e) => ({ key: e.id, event: e, events: [e], babyIds: [e.babyId] }))),
    [showingBoth, shown, twinIds],
  );
  // One strip per baby: two babies' sleeps on one strip would hide who slept when.
  const strips = (showingBoth ? focus : [null]).map((baby) => {
    const own = baby ? events.filter((e) => e.babyId === baby.id) : events;
    const ownDay = baby ? dayEvents.filter((e) => e.babyId === baby.id) : dayEvents;
    return { baby, data: stripData(ownDay, day, now), totals: dayTotals(own, day, now) };
  });
  const stripLabel = (totals: ReturnType<typeof dayTotals>) => ({
    date: formatDate(day, { weekday: 'long', day: 'numeric', month: 'long' }),
    sleep: formatDuration(totals.sleepMs, 'long'),
    feeds: formatNumber(totals.feeds),
    nappies: formatNumber(totals.nappies),
  });
  const whoFor = (ids: string[]) => {
    const list = ids.map((id) => babies.find((item) => item.id === id)).filter((item) => !!item);
    return { names: formatList(list.map((item) => item.name)), babies: list.map((item) => ({ id: item.id, initial: babyInitial(item), tone: babyTone(item, babies) })) };
  };

  return (
    <TabScreen>
      <Header
        type="large-title"
        title={t('screen.title')}
        eyebrow={t('screen.subtitle', { name })}
        action={<IconButton icon="filter" label={t('screen.filter')} badge={filtered} onPress={() => router.push('/timeline-filter')} />}
      />
      <DateStrip selected={new Date(day)} onSelect={(d) => setDay(startOfDay(d))} onAdd={() => router.push('/log')} />
      {showingBoth && (
        <View className="flex-row flex-wrap gap-sm" accessibilityRole="tablist">
          <Chip label={t('screen.allBabies')} variant={only === null ? 'selected' : 'outline'} selected={only === null} onPress={() => setOnly(null)} />
          {twins.map((item) => (
            <Chip key={item.id} label={item.name} variant={only === item.id ? 'selected' : 'outline'} selected={only === item.id} onPress={() => setOnly(item.id)} />
          ))}
        </View>
      )}
      {dayEvents.length === 0 ? (
        <StateView
          kind="empty"
          title={t('screen.emptyTitle', { day: formatDate(day, { weekday: 'long' }) })}
          body={t('screen.emptyBody')}
          action={t('screen.emptyAction')}
          onAction={() => router.push('/log')}
        />
      ) : (
        <>
          <Card>
            {strips.map(({ baby, data, totals }) =>
              baby ? (
                <View key={baby.id} className="gap-sm">
                  <Text variant="label-large" tone="secondary">
                    {baby.name}
                  </Text>
                  <DayStrip data={data} label={t('screen.dayStripFor', { name: baby.name, ...stripLabel(totals) })} />
                </View>
              ) : (
                <DayStrip key="one" data={data} label={t('screen.dayStrip', stripLabel(totals))} />
              ),
            )}
            <View className="flex-row flex-wrap gap-lg">
              <LegendItem tone="sleep" label={t('screen.sleepLegend')} />
              <LegendItem tone="feed" label={t('screen.feedLegend')} />
              <LegendItem tone="nappy" label={t('screen.nappyLegend')} />
            </View>
          </Card>
          {rows.length === 0 ? (
            <StateView kind="empty" size="compact" title={t('screen.emptyFilteredTitle')} body={t('screen.emptyFilteredBody')} action={t('screen.emptyFilteredAction')} onAction={() => setFilter({ groups: ALL_GROUPS, onlyMe: false })} />
          ) : (
            <View>
              {rows.map(({ key, event: e, babyIds }, i) => {
                const text = describe(e);
                return (
                  <TimelineEntry
                    key={key}
                    type={e.type}
                    time={formatTime(e.startAt)}
                    title={text.title}
                    detail={text.detail}
                    value={text.value}
                    pendingSync={e.pendingSync}
                    showRail={i < rows.length - 1}
                    who={showingBoth && only === null ? whoFor(babyIds) : undefined}
                    onPress={() => router.push({ pathname: '/entry/[id]', params: { id: e.id } })}
                  />
                );
              })}
            </View>
          )}
        </>
      )}
    </TabScreen>
  );
}
