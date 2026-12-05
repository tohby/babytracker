import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { TwinsChart } from '@/components/charts/twins-chart';
import { Avatar } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { InsightCard } from '@/components/ui/insight-card';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Text } from '@/components/ui/text';
import { useLogStore } from '@/data/log-store';
import { useFormatPrefs } from '@/hooks/use-format-prefs';
import { babyInitial, babyTone } from '@/lib/baby-tone';
import { formatDate, formatDuration, formatList, formatNumber } from '@/lib/format';
import { startOfDay } from '@/lib/log-summary';
import type { Baby } from '@/lib/onboarding/endpoints';
import { COMPARE_METRICS, compareTwins, dayValue, MIN_SHARED_DAYS, type CompareMetric } from '@/lib/twins-compare';

const DAY = 86_400_000;
const isDuration = (metric: CompareMetric) => metric === 'sleep' || metric === 'naps';

/**
 * Figma M4-16 Trend comparison: Insights while twins are shown together. Day puts today's numbers side by
 * side; Week draws a bar per twin per day and, once there are 3 days logged for both, one calm sentence
 * about the biggest difference. Free for everyone (twins are free). Month comes later.
 */
export function TwinsInsights({ twins, babies, now }: { twins: Baby[]; babies: Baby[]; now: number }) {
  const { t } = useTranslation('insights');
  const { prefs } = useFormatPrefs();
  const { events } = useLogStore();
  const [range, setRange] = useState<'day' | 'week'>('week');
  const [metric, setMetric] = useState<CompareMetric>('sleep');
  const today = startOfDay(now);
  const byBaby = useMemo(() => twins.map((baby) => ({ id: baby.id, events: events.filter((e) => e.babyId === baby.id) })), [twins, events]);
  const names = formatList(twins.map((baby) => baby.name));
  // Nappy or diaper, as the parent chose; metric keys stay "nappies".
  const word = (m: CompareMetric) => (m === 'nappies' && prefs.nappyWord === 'diaper' ? 'diapers' : m);
  const show = (m: CompareMetric, value: number | null) =>
    value === null ? '—' : isDuration(m) ? formatDuration(value) : formatNumber(value, { maximumFractionDigits: 1 });
  const nameOf = (id: string) => twins.find((baby) => baby.id === id)?.name ?? '';

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => today - (6 - i) * DAY), [today]);
  const comparison = useMemo(() => compareTwins(byBaby, days, now, metric), [byBaby, days, now, metric]);

  const insight = (() => {
    if (!comparison.enough) {
      return { title: t('twins.notEnoughTitle'), body: t('twins.notEnoughBody', { names, count: comparison.sharedDays, needed: MIN_SHARED_DAYS }) };
    }
    const diff = comparison.difference;
    if (diff) {
      const amount = isDuration(metric) ? formatDuration(diff.amount, 'long') : formatNumber(diff.amount, { maximumFractionDigits: 1 });
      const count = isDuration(metric) ? undefined : Number(diff.amount.toFixed(1));
      const values = { name: nameOf(diff.more), other: nameOf(diff.less), diff: amount, count };
      return { title: t(`twins.more.${word(metric)}Title`, values), body: t(`twins.more.${word(metric)}Body`, values) };
    }
    // Triplets get the chart and averages, never a "who's different" sentence.
    return twins.length === 2 ? { title: t('twins.similarTitle', { names }), body: t(`twins.similar.${word(metric)}`) } : null;
  })();

  const chartTitle = t(`twins.chart.${word(metric)}`);
  const legend = comparison.series.map((s) => {
    const baby = twins.find((item) => item.id === s.babyId)!;
    return {
      id: s.babyId,
      tone: babyTone(baby, babies),
      values: s.values,
      legend: s.average === null ? baby.name : t('twins.chart.legend', { name: baby.name, value: show(metric, s.average) }),
      spoken: s.average === null ? t('twins.chart.noAverage', { name: baby.name }) : t('twins.chart.babyAverage', { name: baby.name, value: show(metric, s.average) }),
    };
  });

  return (
    <>
      <SegmentedControl
        label={t('range.label')}
        value={range}
        onChange={setRange}
        options={[
          { value: 'day', label: t('range.day') },
          { value: 'week', label: t('range.week') },
        ]}
      />
      {range === 'day' ? (
        <Card>
          <View className="flex-row items-center gap-md">
            <Text variant="heading" accessibilityRole="header" className="flex-1">
              {t('twins.todayTitle')}
            </Text>
            {twins.map((baby) => (
              <View key={baby.id} className="w-[88px] items-end">
                <Avatar size="S" initials={babyInitial(baby)} tone={babyTone(baby, babies)} label={baby.name} />
              </View>
            ))}
          </View>
          {COMPARE_METRICS.map((m) => (
            <View
              key={m}
              accessible
              accessibilityLabel={t('twins.todayRow', {
                metric: t(`twins.metric.${word(m)}`),
                values: formatList(twins.map((baby) => t('twins.chart.babyAverage', { name: baby.name, value: show(m, dayValue(byBaby.find((b) => b.id === baby.id)!.events, today, now, m)) }))),
              })}
              className="flex-row items-center gap-md border-t border-divider pt-md">
              <Text variant="body" className="flex-1">
                {t(`twins.metric.${word(m)}`)}
              </Text>
              {twins.map((baby) => (
                <Text key={baby.id} variant="label-large" tabular numberOfLines={1} className="w-[88px] text-right">
                  {show(m, dayValue(byBaby.find((b) => b.id === baby.id)!.events, today, now, m))}
                </Text>
              ))}
            </View>
          ))}
        </Card>
      ) : (
        <>
          <View className="flex-row flex-wrap gap-sm">
            {COMPARE_METRICS.map((m) => (
              <Chip key={m} label={t(`twins.metric.${word(m)}`)} variant={metric === m ? 'selected' : 'outline'} selected={metric === m} onPress={() => setMetric(m)} />
            ))}
          </View>
          <TwinsChart
            title={chartTitle}
            range={t('twins.chart.range', { names })}
            days={days.map((d) => formatDate(d, { weekday: 'short' }))}
            series={legend}
            summary={t('twins.chart.summary', { title: chartTitle, averages: formatList(legend.map((s) => s.spoken)) })}
          />
          {insight && <InsightCard tone="care" icon="sparkle" title={insight.title} body={insight.body} />}
        </>
      )}
    </>
  );
}
