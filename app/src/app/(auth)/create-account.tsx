import { router } from 'expo-router';

import { EmailAuth } from '@/components/auth/email-auth';

/** Create account (Figma page Sign in `241:2`, built in `EmailAuth`). */
export default function CreateAccount() {
  return <EmailAuth initialIntent="create_account" onBack={() => router.canGoBack() ? router.back() : router.replace('/welcome')} />;
}
