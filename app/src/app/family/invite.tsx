import { router } from 'expo-router';
import { useState } from 'react';
import { Share, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useLogContext } from '@/components/log/use-log-context';
import { Banner } from '@/components/ui/banner';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { OptionCard } from '@/components/ui/option-card';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { useToast } from '@/components/ui/toast';
import { familyErrorMessage, refreshFamily } from '@/hooks/use-family';
import { familyApi, formatInviteCode, type InviteRole } from '@/lib/family';

/**
 * V2-G02 Invite a caregiver (`Sheet content/Invite caregiver`): pick a role, then email the invite
 * or share a link. Both make a single-use invite that works for 7 days.
 */
export default function InviteSheet() {
  const { t } = useTranslation('family');
  const { baby, name } = useLogContext();
  const toast = useToast();
  const [role, setRole] = useState<InviteRole>('caregiver');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState<'email' | 'link' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isOwner = baby?.role === 'owner';
  const trimmed = email.trim();

  const send = async () => {
    if (!baby || busy) return;
    setBusy('email');
    setError(null);
    try {
      const { data } = await familyApi.createInvite(baby.id, role, trimmed);
      refreshFamily();
      toast.show({ message: t('inviteSheet.sent', { email: data.email ?? trimmed }), position: 'top' });
      router.back();
    } catch (e) {
      setError(familyErrorMessage(t, e, name));
    } finally {
      setBusy(null);
    }
  };

  const shareLink = async () => {
    if (!baby || busy) return;
    setBusy('link');
    setError(null);
    try {
      const { data } = await familyApi.createInvite(baby.id, role);
      refreshFamily();
      // The link is inside the message so it survives apps that drop the separate `url` field.
      const result = await Share.share({ message: t('inviteSheet.shareMessage', { name, url: data.url, code: formatInviteCode(data.code) }) });
      if (result.action === Share.sharedAction) router.back();
    } catch (e) {
      setError(familyErrorMessage(t, e, name));
    } finally {
      setBusy(null);
    }
  };

  return (
    <BottomSheet size="tall" title={t('inviteSheet.title')} subtitle={t('inviteSheet.subtitle', { name })} onClose={() => router.back()}>
      {!isOwner && <Banner type="info" message={t('inviteSheet.ownerOnly', { name })} />}
      {error && <Banner type="error" message={error} />}
      <View className="gap-md">
        <Text variant="label-large">{t('inviteSheet.role')}</Text>
        <OptionCard title={t('inviteSheet.caregiver')} detail={t('inviteSheet.caregiverDetail')} selected={role === 'caregiver'} onPress={() => setRole('caregiver')} />
        <OptionCard title={t('inviteSheet.viewer')} detail={t('inviteSheet.viewerDetail')} selected={role === 'viewer'} onPress={() => setRole('viewer')} />
      </View>
      <View className="gap-md">
        <Text variant="label-large" accessibilityRole="header">
          {t('inviteSheet.byEmail')}
        </Text>
        <TextField
          label={t('inviteSheet.email')}
          placeholder={t('inviteSheet.emailPlaceholder')}
          value={email}
          onChangeText={(v) => {
            setEmail(v);
            setError(null);
          }}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="send"
          onSubmitEditing={() => trimmed && void send()}
          disabled={!isOwner}
        />
        <Button label={t('inviteSheet.send')} loading={busy === 'email'} disabled={!isOwner || !trimmed || busy === 'link'} onPress={() => void send()} />
      </View>
      <View className="flex-row items-center gap-md">
        <View className="h-px flex-1 bg-border-default" />
        <Text variant="caption" tone="secondary">
          {t('inviteSheet.or')}
        </Text>
        <View className="h-px flex-1 bg-border-default" />
      </View>
      <View className="gap-md">
        <Text variant="label-large" accessibilityRole="header">
          {t('inviteSheet.byLink')}
        </Text>
        <Text variant="body-small" tone="secondary">
          {t('inviteSheet.linkBody', { name })}
        </Text>
        <Button hierarchy="secondary" leadingIcon="share" label={t('inviteSheet.share')} loading={busy === 'link'} disabled={!isOwner || busy === 'email'} onPress={() => void shareLink()} />
      </View>
    </BottomSheet>
  );
}
