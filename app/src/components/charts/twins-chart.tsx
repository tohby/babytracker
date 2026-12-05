import { View } from 'react-native';

import { LegendItem } from '@/components/charts/legend-item';
import { Badge } from '@/components/ui/badge';
import { Text } from '@/components/ui/text';
import { featureStrongBg, type FeatureTone } from '@/constants/tones';
import { useElevation } from '@/hooks/use-elevation';

export type TwinsChartSeries = {
  id: string;
  /** Legend text, already formatted (e.g. "Ada · 13h 10m"). */
  legend: string;
  tone: FeatureTone;
  /** One value per day; null where nothing was logged (drawn as a stub, not a zero). */
  values: (number | null)[];
};

const PLOT = 136;

/**
 * Figma M4-16 `Sleep per day`: a bar per twin per day, side by side in each baby's colour, day labels
 * underneath and a legend naming each twin. `summary` is the text alternative for screen readers.
 */
export function TwinsChart({
  title,
  range,
  days,
  series,
  footer,
  summary,
}: {
  title: string;
  range: string;
  /** Short weekday labels, already localised. */
  days: string[];
  series: TwinsChartSeries[];
  footer?: string;
  summary: string;
}) {
  const shadow = useElevation('card');
  const max = Math.max(1, ...series.flatMap((s) => s.values.map((v) => v ?? 0)));
  return (
    <View style={{ boxShadow: shadow }} className="gap-lg rounded-2xl bg-background-surface p-lg">
      <View className="flex-row flex-wrap items-center justify-between gap-sm">
        <Text variant="heading" accessibilityRole="header" className="flex-shrink">
          {title}
        </Text>
        <Badge label={range} />
      </View>
      <View accessible accessibilityLabel={summary} className="gap-sm">
        <View style={{ height: PLOT }} className="flex-row items-end justify-between">
          {days.map((_, d) => (
            <View key={d} className="flex-row items-end gap-2xs" accessibilityElementsHidden>
              {series.map((s) => {
                const value = s.values[d];
                return (
                  <View
                    key={s.id}
                    style={{ height: value === null ? 4 : Math.max(6, (value / max) * PLOT) }}
                    className={`w-[10px] rounded-full ${value === null ? 'bg-border-default' : featureStrongBg[s.tone]}`}
                  />
                );
              })}
            </View>
          ))}
        </View>
        <View className="flex-row justify-between" accessibilityElementsHidden>
          {days.map((label, d) => (
            <Text key={d} variant="caption" tone="tertiary" numberOfLines={1} className="text-center" style={{ width: series.length * 12 + 8 }}>
              {label}
            </Text>
          ))}
        </View>
      </View>
      <View className="flex-row flex-wrap gap-lg">
        {series.map((s) => (
          <LegendItem key={s.id} tone={s.tone} label={s.legend} />
        ))}
      </View>
      {!!footer && (
        <Text variant="caption" tone="secondary">
          {footer}
        </Text>
      )}
    </View>
  );
}
