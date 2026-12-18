import { GlassContainer, GlassView } from 'expo-glass-effect';
import { useEffect, useRef, useState } from 'react';
import { I18nManager, Pressable, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { useUniwind } from 'uniwind';

import { TABS, type TabName } from '@/components/chrome/tabs';
import { TimerAccessory } from '@/components/chrome/timer-accessory';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useThemeColors } from '@/hooks/use-theme-colors';

/** Spring for the selection capsule sliding between tabs: quick, with a slight settle, like the system tab bar. */
const SLIDE = { damping: 20, stiffness: 260, mass: 0.9 };

/**
 * Figma `iOS/Tab bar`: four destinations in a glass platter and an independent Log button. Used on iOS 26; iOS 27+
 * uses the system tab bar (see the tabs layout).
 */
export function GlassTabBar({ active, onSelect, onLog }: { active: TabName; onSelect: (tab: TabName) => void; onLog: () => void }) {
  const { t } = useTranslation();
  const { theme } = useUniwind();
  const colors = useThemeColors();
  const colorScheme = theme === 'dark' ? 'dark' : 'light';
  const reduceMotion = useReducedMotion();
  const [rowWidth, setRowWidth] = useState(0);
  const tabWidth = rowWidth / TABS.length;
  const index = Math.max(0, TABS.findIndex((tab) => tab.name === active));

  // The capsule's offset from the start edge; negative in right-to-left layouts, where `start` is the right edge.
  const offset = useSharedValue(0);
  const swell = useSharedValue(1);
  const placed = useRef(false);
  useEffect(() => {
    if (!tabWidth) return;
    const target = index * tabWidth * (I18nManager.isRTL ? -1 : 1);
    if (!placed.current || reduceMotion) {
      // First layout (or Reduce Motion): put it in place without sliding in from the first tab.
      placed.current = true;
      offset.value = target;
      return;
    }
    offset.value = withSpring(target, SLIDE);
    // Like the system lens, the capsule lifts while it travels and settles on the new tab.
    swell.value = withSequence(withTiming(1.12, { duration: 140 }), withSpring(1, SLIDE));
  }, [index, tabWidth, reduceMotion, offset, swell]);

  const capsule = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }, { scaleX: swell.value }, { scaleY: swell.value }] }));

  return (
    <GlassContainer spacing={12} style={{ height: 62, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <GlassView glassEffectStyle="regular" colorScheme={colorScheme} style={{ height: 62, flex: 1, borderRadius: 31, padding: 4 }}>
        <View accessibilityRole="tablist" className="flex-1 flex-row" onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}>
          {/* One selection capsule that moves between tabs (not a pill per tab), so a tab change animates. A solid
              fill, not nested glass: a glass highlight is near-invisible on the glass platter, and teal primary is too
              close to the ink icon colour to carry the state on its own. */}
          {tabWidth > 0 && (
            <Animated.View
              pointerEvents="none"
              className="absolute bottom-0 top-0 rounded-full bg-state-selected"
              style={[{ start: 0, width: tabWidth }, capsule]}
            />
          )}
          {TABS.map((tab) => {
            const selected = tab.name === active;
            return (
              <Pressable
                key={tab.name}
                accessibilityRole="tab"
                accessibilityLabel={t(tab.label)}
                accessibilityState={{ selected }}
                onPress={() => onSelect(tab.name)}
                className="min-w-0 flex-1 items-center justify-center gap-[2px] rounded-full">
                <Icon name={tab.icon} size={24} tone={selected ? 'color/primary/default' : 'color/icon/secondary'} />
                <Text variant="tab-label" tone={selected ? 'brand' : 'secondary'} numberOfLines={1} adjustsFontSizeToFit>
                  {t(tab.label)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </GlassView>
      <Pressable accessibilityRole="button" accessibilityLabel={t('nav.logEvent')} onPress={onLog} style={{ width: 62, height: 62, borderRadius: 31 }}>
        <GlassView glassEffectStyle="regular" isInteractive colorScheme={colorScheme} tintColor={colors['color/primary/default']} style={{ flex: 1, borderRadius: 31, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="plus" size={28} tone="color/icon/on-primary" />
        </GlassView>
      </Pressable>
    </GlassContainer>
  );
}

export function GlassTimerAccessory() {
  const { theme } = useUniwind();
  return (
    <GlassView glassEffectStyle="regular" colorScheme={theme === 'dark' ? 'dark' : 'light'} style={{ height: 52, borderRadius: 26 }}>
      <TimerAccessory />
    </GlassView>
  );
}
