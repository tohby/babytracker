import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { StackScreen } from '@/components/screen';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { Mascot } from '@/components/ui/mascot';
import { Spinner } from '@/components/ui/spinner';
import { StateView } from '@/components/ui/state-view';
import { Text } from '@/components/ui/text';
import { refreshBabies } from '@/hooks/use-babies';
import { selectBaby, selectTwins } from '@/hooks/use-current-baby';
import { familyErrorMessage } from '@/hooks/use-family';
import { useSession } from '@/hooks/use-session';
import { ApiError, NetworkError } from '@/lib/api';
import { authApi } from '@/lib/auth/endpoints';
import { familyApi, pendingInvite, type InvitePreview } from '@/lib/family';
import { formatDate, formatList } from '@/lib/format';
import type { Baby } from '@/lib/onboarding/endpoints';

/** "Tobi", or "Tobi and Kemi" when the invite shares several babies. */
const names = (preview: InvitePreview) => formatList((preview.babies?.length ? preview.babies : [preview.baby]).map((item) => item.name));

type Problem = 'notFound' | 'expired' | 'used' | 'offline' | 'tooMany';

function problemFor(error: unknown): Problem {
  if (error instanceof NetworkError) return 'offline';
  if (error instanceof ApiError) {
    if (error.code === 'invite_expired') return 'expired';
    if (error.code === 'invite_used') return 'used';
    if (error.status === 429) return 'tooMany';
  }
  return 'notFound';
}

/**
 * V2-G07 Accept invite (Figma 526:10453). Opened from an invite link (nappa://invite/CODE, via +native-intent) or a typed code: shows who
 * is inviting you to which babies (one invite can cover twins or siblings), then joins all of them. Joining finishes onboarding, so a new partner lands on Home.
 */
export default function AcceptInviteScreen() {
  const { t } = useTranslation('family');
  const { code = '' } = useLocalSearchParams<{ code?: string }>();
  const { updateUser } = useSession();
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    pendingInvite.clear();
    let cancelled = false;
    familyApi
      .preview(code)
      .then(({ data }) => !cancelled && setPreview(data))
      .catch((e) => !cancelled && setProblem(problemFor(e)));
    return () => {
      cancelled = true;
    };
  }, [code, attempt]);

  const retry = () => {
    setProblem(null);
    setAttempt((a) => a + 1);
  };

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const openBaby = (babyId: string) => {
    selectBaby(babyId);
    refreshBabies();
    router.replace('/');
  };

  /** An invite for twins opens them in "Both" mode (even if you were already on one); otherwise the main baby. */
  const openJoined = (main: Baby, joined: Baby[]) => {
    const group = main.twin_group;
    const shared = Math.max(preview?.babies?.length ?? 1, joined.length);
    if (group && shared >= 2) {
      selectTwins(group);
      refreshBabies();
      router.replace('/');
      return;
    }
    openBaby(main.id);
  };

  const join = async () => {
    if (!preview || joining) return;
    setJoining(true);
    setError(null);
    try {
      const { data: baby, babies: joined = [] } = await familyApi.accept(code);
      // Joining finished onboarding on the server; refresh the user so the app leaves onboarding.
      const me = await authApi.me().catch(() => null);
      if (me) updateUser(me.data);
      openJoined(baby, joined);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'already_member') {
        openBaby(preview.baby.id);
        return;
      }
      if (e instanceof ApiError && ['invite_expired', 'invite_used', 'invite_not_found'].includes(e.code)) setProblem(problemFor(e));
      else setError(familyErrorMessage(t, e, names(preview)));
    } finally {
      setJoining(false);
    }
  };

  if (problem) {
    return (
      <StackScreen backIcon="close" onBack={close}>
        <StateView
          kind={problem === 'offline' ? 'offline' : 'error'}
          title={t(`accept.${problem}Title`)}
          body={t(`accept.${problem}Body`)}
          action={problem === 'offline' || problem === 'tooMany' ? t('accept.retry') : t('accept.close')}
          onAction={problem === 'offline' || problem === 'tooMany' ? retry : close}
        />
      </StackScreen>
    );
  }

  if (!preview) {
    return (
      <StackScreen backIcon="close" onBack={close}>
        <View className="items-center gap-md pt-2xl">
          <Spinner />
          <Text variant="body-small" tone="secondary">
            {t('accept.loading')}
          </Text>
        </View>
      </StackScreen>
    );
  }

  const name = names(preview);
  const viewer = preview.role === 'viewer';
  return (
    <StackScreen
      backIcon="close"
      onBack={close}
      footer={
        <>
          {preview.already_member ? (
            <Button label={t('accept.open', { name })} onPress={() => openBaby(preview.baby.id)} />
          ) : (
            <Button wrap label={t('accept.join', { name })} loading={joining} onPress={() => void join()} />
          )}
          <Button hierarchy="tertiary" label={t('accept.notNow')} onPress={close} />
        </>
      }>
      <View className="items-center">
        <Mascot pose="happy" size={140} />
      </View>
      <View className="gap-sm">
        <Text variant="title-large" accessibilityRole="header" className="text-center">
          {t('accept.title', { name })}
        </Text>
        <Text variant="body" tone="secondary" className="text-center">
          {preview.invited_by
            ? t(viewer ? 'accept.invitedByViewer' : 'accept.invitedByCaregiver', { inviter: preview.invited_by.name })
            : t(viewer ? 'accept.invitedViewer' : 'accept.invitedCaregiver')}
        </Text>
        <Text variant="body" tone="secondary" className="text-center">
          {t(viewer ? 'accept.viewerBody' : 'accept.caregiverBody')}
        </Text>
        <Text variant="caption" tone="tertiary" className="text-center">
          {t('accept.expires', { date: formatDate(preview.expires_at, { day: 'numeric', month: 'long' }) })}
        </Text>
      </View>
      {preview.already_member && <Banner type="info" message={t('accept.alreadyMember', { name })} />}
      {error && <Banner type="error" message={error} />}
    </StackScreen>
  );
}
