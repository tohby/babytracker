import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { NativeTabs } from 'expo-router/native-tabs';
import { Platform, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AndroidFab, AndroidNavBar } from '@/components/chrome/android-nav-bar';
import { BottomNav } from '@/components/chrome/bottom-nav';
import { GlassTabBar, GlassTimerAccessory } from '@/components/chrome/glass-tab-bar';
import { TabBarInsetContext } from '@/components/chrome/tab-bar-inset';
import { TimerAccessory, timerRoute, useRunningTimer } from '@/components/chrome/timer-accessory';
import { TABS, type TabName } from '@/components/chrome/tabs';
import { TimerMiniBar } from '@/components/tracking/timer-mini-bar';
import { Typography } from '@/constants/theme';
import { useLogStore } from '@/data/log-store';
import { useLiquidGlass, useNativeTabBar } from '@/hooks/use-liquid-glass';
import { useThemeColors } from '@/hooks/use-theme-colors';

const openLog = () => router.push('/log');

/**
 * Nappa TabLayout: the one place that forks navigation chrome by platform (Figma "iOS / Liquid Glass" matrix,
 * `iOS/Tab bar`, 330:1712; its "Tab change" row shows the lens motion).
 * - iOS 27+ with Reduce Transparency off: the system tab bar (NativeTabs), so the selected tab gets the real Liquid
 *   Glass lens and its morphing animation. Log is the prominent tab: its own glass circle beside the four tabs, as in
 *   Figma. It is `disabled`, so it is never selected; pressing it opens the quick-log sheet. The running timer is the
 *   bar's bottom accessory.
 * - iOS 26 with Reduce Transparency off: the Figma floating glass platter and separate Log button, with an animated
 *   selection capsule (the system bar can't place Log apart before iOS 27).
 * - iOS < 26 or Reduce Transparency: the solid V2 Bottom nav + FAB, with the Timer mini bar docked above it.
 * - Android: the Material 3 Android/Navigation bar + a separate 56 dp FAB.
 * Intended difference from Figma on iOS 26: the selection is a solid state/selected capsule, not the glass lens.
 */
export default function TabLayout() {
  const glass = useLiquidGlass();
  const native = useNativeTabBar();
  return native ? <SystemTabs /> : <SharedTabs glass={glass} />;
}

function SystemTabs() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  // Only whether a timer runs: the accessory ticks on its own, so the whole bar doesn't re-render every second.
  const { timers } = useLogStore();
  const tab = Typography['V2/Tab label'];
  const label = { fontFamily: tab.fontFamily, fontSize: tab.fontSize };
  return (
    // The system bar insets each tab's first scroll view itself; screens only add the extra 24.
    <TabBarInsetContext.Provider value={24}>
      <NativeTabs
        tintColor={colors['color/primary/default']}
        iconColor={{ default: colors['color/icon/primary'], selected: colors['color/primary/default'] }}
        labelStyle={{
          default: { ...label, color: colors['color/text/primary'] },
          selected: { ...label, color: colors['color/primary/default'] },
        }}
        screenListeners={{
          // A disabled tab still reports the press (`isPrevented`), without being selected.
          tabPress: (e) => {
            if (e.target?.startsWith('quick-log')) openLog();
          },
        }}>
        {TABS.map((item) => (
          <NativeTabs.Trigger key={item.name} name={item.name}>
            <NativeTabs.Trigger.Icon src={item.tabIcon} renderingMode="template" />
            <NativeTabs.Trigger.Label>{t(item.label)}</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
        ))}
        <NativeTabs.Trigger name="quick-log" prominent disabled>
          <NativeTabs.Trigger.Icon src={require('@/assets/tab-icons/plus.png')} renderingMode="template" />
          <NativeTabs.Trigger.Label>{t('nav.log')}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        {timers.length > 0 && (
          <NativeTabs.BottomAccessory>
            <TimerAccessory />
          </NativeTabs.BottomAccessory>
        )}
      </NativeTabs>
    </TabBarInsetContext.Provider>
  );
}

const NAV_HEIGHT = 64;
const MINI_BAR = 64;

function SharedTabs({ glass }: { glass: boolean }) {
  const insets = useSafeAreaInsets();
  const running = useRunningTimer();
  const { stopTimer } = useLogStore();
  const reduceMotion = useReducedMotion();
  const android = Platform.OS === 'android';
  // Bar height + 24 so content clears it; plus the mini bar (and its 8 gap) when a timer is docked.
  const barBlock = android ? 80 + insets.bottom + 72 : (glass ? 62 : NAV_HEIGHT) + 8 + insets.bottom;
  const inset = barBlock + 24 + (running ? MINI_BAR + 8 : 0);
  return (
    <TabBarInsetContext.Provider value={inset}>
      <Tabs
        // Cross-fade the screens on a tab change; no animation with Reduce Motion.
        screenOptions={{ headerShown: false, animation: reduceMotion ? 'none' : 'fade' }}
        tabBar={({ state, navigateToTab }) => {
          const active = state.routes[state.index]?.name as TabName;
          const select = (name: TabName) => {
            const route = state.routes.find((r) => r.name === name);
            if (route) navigateToTab(route.key);
          };
          const mini = running && (glass ? <GlassTimerAccessory /> : (
            <TimerMiniBar
              kind={running.timer.kind === 'sleep' ? 'sleep' : 'nursing'}
              label={running.label}
              elapsed={running.elapsed}
              onOpen={() => router.push(timerRoute(running.timer))}
              onStop={() => stopTimer(running.timer.babyId)}
            />
          ));
          if (android) {
            return (
              <View pointerEvents="box-none" className="absolute inset-x-0 bottom-0">
                <View pointerEvents="box-none" className="gap-sm px-page pb-lg">
                  {mini}
                  <View className="items-end">
                    <AndroidFab onPress={openLog} />
                  </View>
                </View>
                <AndroidNavBar active={active} onSelect={select} />
              </View>
            );
          }
          return (
            <View pointerEvents="box-none" style={{ paddingBottom: insets.bottom + 8 }} className="absolute inset-x-0 bottom-0 gap-sm px-page">
              {mini}
              {glass ? <GlassTabBar active={active} onSelect={select} onLog={openLog} /> : <BottomNav active={active} onSelect={select} onLog={openLog} />}
            </View>
          );
        }}>
        {TABS.map((item) => (
          <Tabs.Screen key={item.name} name={item.name} />
        ))}
        <Tabs.Screen name="quick-log" options={{ href: null }} />
      </Tabs>
    </TabBarInsetContext.Provider>
  );
}
