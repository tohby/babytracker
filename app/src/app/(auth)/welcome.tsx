import { router } from 'expo-router';

import { IntroScreen } from '@/components/auth/intro-screen';

/** Intro screens (Figma page Onboarding screen `219:6117`, built in `IntroScreen`). */
export default function Welcome() {
  return <IntroScreen onCreate={() => router.push('/create-account')} onLogin={() => router.push('/sign-in')} />;
}
