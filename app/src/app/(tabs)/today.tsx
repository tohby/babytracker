import { router } from 'expo-router';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { TabScreen } from '@/components/screen';
import { DaySummary } from '@/components/tracking/day-summary';
import { NapSlot } from '@/components/tracking/nap-slot';
import { SinceLastTile } from '@/components/tracking/since-last-tile';
import { TwinsToday } from '@/components/tracking/twins-today';
import { Banner } from '@/components/ui/banner';
import { ChildSwitcher } from '@/components/ui/child-switcher';
import { Header } from '@/components/ui/header';
import { IconButton } from '@/components/ui/icon-button';
import { IconTile } from '@/components/ui/icon-tile';
import { ListGroup, ListRow } from '@/components/ui/list-row';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { StateView } from '@/components/ui/state-view';
import { SyncStatus } from '@/components/ui/sync-status';
import { Text } from '@/components/ui/text';
import { timerElapsedMs } from '@/data/log-events';
import { useBabyEvents, useBabyTimer, useLogStore } from '@/data/log-store';
import { useCurrentBaby } from '@/hooks/use-current-baby';
import { useEventText } from '@/hooks/use-event-text';
import { useFormatPrefs } from '@/hooks/use-format-prefs';
import { useNow } from '@/hooks/use-now';
import { useSession } from '@/hooks/use-session';
import { babyInitial, babyTone } from '@/lib/baby-tone';
import { elapsedMs, formatDate, formatDuration, formatList, formatNumber, formatTime } from '@/lib/format';
import { getGreetingPeriod } from '@/lib/greeting';
import { dayTotals, feedDue, lastOf, sevenDayAverage, startOfDay } from '@/lib/log-summary';

/** V2-C01–C05 Today: the daily dashboard (normal, nap running, first day, loading, offline). */
export default function TodayScreen() {
  const { t } = useTranslation('home');
  const now = useNow(timerTick());
  const { user, offline: sessionOffline } = useSession();
  const { baby, babies, twins, showingBoth, loading: babiesLoading, failed } = useCurrentBaby();
  const { ready, lastSyncSucceeded } = useLogStore();
  const { timer } = useBabyTimer(baby?.id);
  const events = useBabyEvents(baby?.id);
  const describe = useEventText(events);
  const { prefs } = useFormatPrefs();
  const name = baby?.name ?? '';

  const firstDay = ready && events.length === 0;

  const shownTogether = showingBoth ? twins : baby ? [baby] : [];
  const header = (
    <Header
      type="home"
      eyebrow={t(`greeting.${getGreetingPeriod(new Date(now))}`)}
      title={showingBoth ? t('twins.title', { names: formatList(twins.map((item) => item.name)) }) : name ? t('familyName', { name }) : t('familyNameFallback')}
      avatar={{ initials: (user?.name ?? user?.email ?? '').slice(0, 1).toUpperCase(), photo: user?.avatar_url ? { uri: user.avatar_url } : undefined }}
      action={<IconButton icon="settings" label={t('openSettings')} onPress={() => router.push('/settings')} />}
    />
  );
  // M4-12: with more than one baby, the switcher sits under the header (one baby, or twins together).
  const switcher = babies.length > 1 && shownTogether.length > 0 && (
    <ChildSwitcher
      kids={shownTogether.map((item) => ({ name: item.name, initials: babyInitial(item), tone: babyTone(item, babies) }))}
      name={showingBoth ? formatList(twins.map((item) => item.name)) : name}
      onPress={() => router.push('/child-switcher')}
    />
  );

  // C04 loading: the saved logs or the baby aren't back yet.
  if (!ready || (babiesLoading && !baby)) {
    return (
      <TabScreen>
        {header}
        <Skeleton type="card" />
        <Skeleton type="row" />
        <Skeleton type="tiles" />
        <View className="flex-row items-center gap-sm">
          <Spinner />
          <Text variant="body-small" tone="secondary">
            {t('v2.loading')}
          </Text>
        </View>
      </TabScreen>
    );
  }

  const offline = sessionOffline || failed;
  if (showingBoth) {
    return (
      <TabScreen>
        {header}
        {switcher}
        {offline && <Banner type="offline" message={t('v2.offline', { count: 0 })} action={t('v2.offlineDetails')} onAction={() => router.push('/sync')} />}
        <TwinsToday twins={twins} now={now} />
      </TabScreen>
    );
  }

  const pending = events.filter((e) => e.pendingSync).length;
  const lastFeed = lastOf(events, ['feed', 'nursing', 'solids']);
  const lastSleep = events.find((e) => e.type === 'sleep');
  const lastNappy = lastOf(events, 'nappy');
  const due = feedDue(events, now);
  const today = startOfDay(now);
  const totals = dayTotals(events, today, now);
  const avg = sevenDayAverage(events, today);
  const sleepingNow = timer?.kind === 'sleep';

  const change = (value: number, base: number | undefined, fmt: (n: number) => string) => {
    if (base === undefined) return t('v2.summary.noAvg');
    const diff = value - base;
    if (Math.abs(diff) < (fmt === formatNumberRound ? 0.5 : 5 * 60_000)) return t('v2.summary.same');
    return t(diff > 0 ? 'v2.summary.more' : 'v2.summary.less', { value: fmt(Math.abs(diff)) });
  };


  const tile = (label: string, value: string, detail: string) => ({ label, value, detail, a11y: t('v2.tiles.a11y', { label, value, detail }) });
  const feedTile = tile(
    t('v2.tiles.lastFeed'),
    lastFeed ? formatDuration(elapsedMs(lastFeed.startAt, now)) : t('tiles.empty'),
    lastFeed ? (describe(lastFeed).value ? t('v2.tiles.feedDetail', { what: describe(lastFeed).title, amount: describe(lastFeed).value }) : describe(lastFeed).title) : t('v2.tiles.noFeeds'),
  );
  const sleepTile = sleepingNow
    ? tile(t('v2.tiles.asleepFor'), formatDuration(timerElapsedMs(timer!, now)), t('v2.tiles.fellAsleep', { time: formatTime(timer!.startedAt) }))
    : tile(
        t('v2.tiles.awakeFor'),
        lastSleep?.endAt ? formatDuration(elapsedMs(lastSleep.endAt, now)) : t('tiles.empty'),
        lastSleep?.endAt ? t('v2.tiles.woke', { time: formatTime(lastSleep.endAt) }) : t('v2.tiles.logNap'),
      );
  const nappyTile = tile(
    t(prefs.nappyWord === 'diaper' ? 'v2.tiles.lastDiaper' : 'v2.tiles.lastNappy'),
    lastNappy ? formatDuration(elapsedMs(lastNappy.startAt, now)) : t('tiles.empty'),
    lastNappy ? (describe(lastNappy).detail ?? '') : t('v2.tiles.noneYet'),
  );

  return (
    <TabScreen>
      {header}
      {switcher}
      {offline && <Banner type="offline" message={t('v2.offline', { count: pending })} action={t('v2.offlineDetails')} onAction={() => router.push('/sync')} />}
      <NapSlot baby={baby} events={events} now={now} />
      {due && (
        <ListGroup>
          <ListRow
            leading={<IconTile icon="bottle" tone="feed" />}
            title={t('v2.feedDue.title', { time: formatTime(due.dueAt) })}
            subtitle={
              lastFeed && describe(lastFeed).value
                ? t('v2.feedDue.detail', { interval: formatDuration(due.intervalMs, 'long'), amount: describe(lastFeed).value })
                : t('v2.feedDue.detailPlain', { interval: formatDuration(due.intervalMs, 'long') })
            }
            trailing={{ kind: 'value', value: due.dueAt > now ? t('v2.feedDue.in', { duration: formatDuration(due.dueAt - now) }) : t('v2.feedDue.overdue') }}
            onPress={() => router.push('/log/feed')}
          />
        </ListGroup>
      )}
      <View className="flex-row items-center justify-between gap-sm">
        <Text variant="heading" accessibilityRole="header">
          {t('sinceLast.heading')}
        </Text>
        <SyncStatus state={offline ? 'offline' : pending ? 'syncing' : lastSyncSucceeded ? 'synced' : 'offline'} label={offline ? t('v2.sync.offline') : pending ? t('v2.sync.pending') : lastSyncSucceeded ? t('v2.sync.synced') : t('v2.sync.local')} />
      </View>
      <View className="flex-row gap-md">
        <SinceLastTile tone="feed" label={feedTile.label} value={feedTile.value} detail={feedTile.detail} accessibilityLabel={feedTile.a11y} onPress={() => router.push('/log/feed')} />
        <SinceLastTile tone="sleep" label={sleepTile.label} value={sleepTile.value} detail={sleepTile.detail} accessibilityLabel={sleepTile.a11y} onPress={() => router.push(sleepingNow && baby ? { pathname: '/log/sleep-timer', params: { baby: baby.id } } : '/log/nap')} />
        <SinceLastTile tone="nappy" label={nappyTile.label} value={nappyTile.value} detail={nappyTile.detail} accessibilityLabel={nappyTile.a11y} onPress={() => router.push('/log/nappy')} />
      </View>
      {firstDay ? (
        <StateView kind="empty" size="compact" title={t('v2.firstDay.title', { name })} body={t('v2.firstDay.body')} action={t('v2.firstDay.link')} onAction={() => router.push('/log')} />
      ) : (
        <DaySummary
          title={t('v2.summary.title')}
          date={formatDate(now, { weekday: 'short', day: 'numeric', month: 'short' })}
          sleep={{ value: formatDuration(totals.sleepMs), label: t('v2.summary.sleep'), change: change(totals.sleepMs, avg?.sleepMs, (n) => formatDuration(n)) }}
          feeds={{ value: formatNumber(totals.feeds), label: t('v2.summary.feeds'), change: change(totals.feeds, avg?.feeds, formatNumberRound) }}
          nappies={{ value: formatNumber(totals.nappies), label: t(prefs.nappyWord === 'diaper' ? 'v2.summary.diapers' : 'v2.summary.nappies'), change: change(totals.nappies, avg?.nappies, formatNumberRound) }}
        />
      )}
    </TabScreen>
  );
}

function formatNumberRound(n: number) {
  return formatNumber(Math.round(n));
}

/** Tick every second while a timer could be on screen; the cost is one render per second on Today only. */
function timerTick() {
  return 1000;
}
