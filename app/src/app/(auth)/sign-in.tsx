import { router } from 'expo-router';

import { EmailAuth } from '@/components/auth/email-auth';

/** Sign in (Figma page Sign in `241:2`, built in `EmailAuth`). */
export default function SignIn() {
  return <EmailAuth initialIntent="sign_in" onBack={() => router.canGoBack() ? router.back() : router.replace('/welcome')} />;
}
