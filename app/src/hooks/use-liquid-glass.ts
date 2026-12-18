import { isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Platform } from 'react-native';

import { useReduceTransparency } from '@/hooks/use-reduce-transparency';

/** iOS 26+ with the Liquid Glass API. Checked once: it can't change while the app runs. */
const glassSupported = Platform.OS === 'ios' && isGlassEffectAPIAvailable() && isLiquidGlassAvailable();

/**
 * iOS 27+ also has the tab bar's prominent tab (`UITabBarController.prominentTabIdentifier`), which gives the Log
 * button its own glass circle beside the four tabs, as in Figma. Below 27 the system bar would put Log inline as a
 * fifth tab, so those versions keep the custom platter.
 */
const nativeTabBarSupported = glassSupported && Number.parseInt(String(Platform.Version), 10) >= 27;

/**
 * Whether floating chrome should be Liquid Glass: iOS 26+ AND Reduce Transparency off. Otherwise the solid V2
 * Bottom nav / Top bar are the correct design (not a degraded one). Android never uses glass.
 */
export function useLiquidGlass(): boolean {
  const reduceTransparency = useReduceTransparency();
  return glassSupported && !reduceTransparency;
}

/**
 * Whether the tabs use the system tab bar (`NativeTabs`): Liquid Glass is on and iOS is 27+. The system then
 * draws the selected-tab glass lens and animates it between tabs.
 */
export function useNativeTabBar(): boolean {
  return useLiquidGlass() && nativeTabBarSupported;
}
