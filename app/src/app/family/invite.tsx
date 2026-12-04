import { router } from 'expo-router';
import { useState } from 'react';
import { Share, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useLogContext } from '@/components/log/use-log-context';
import { Avatar } from '@/components/ui/avatar';
import { Banner } from '@/components/ui/banner';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { ListGroup, ListRow } from '@/components/ui/list-row';
import { OptionCard } from '@/components/ui/option-card';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { useToast } from '@/components/ui/toast';
import { useCurrentBaby } from '@/hooks/use-current-baby';
import { familyErrorMessage, refreshFamily } from '@/hooks/use-family';
import { babyInitial, babyTone } from '@/lib/baby-tone';
import { familyApi, formatInviteCode, type InviteRole } from '@/lib/family';
import { formatList } from '@/lib/format';

/**
 * V2-G02 Invite a caregiver (`Sheet content/Invite caregiver`): pick a role, then email the invite
 * or share a link. Both make a single-use invite that works for 7 days. With more than one baby of your
 * own, you also pick which babies it shares; twins are ticked together by default.
 */
export default function InviteSheet() {
  const { t } = useTranslation('family');
  const { baby: shown } = useLogContext();
  const { babies, twins } = useCurrentBaby();
  const toast = useToast();
  // Only the owner shares a baby, so only babies you own can be added.
  const owned = babies.filter((item) => item.role === 'owner');
  const defaults = (twins.length ? twins : shown ? [shown] : []).filter((item) => item.role === 'owner').map((item) => item.id);
  // null until the parent changes it, so the default follows the babies once they load.
  const [picked, setPicked] = useState<string[] | null>(null);
  const selectedIds = picked ?? defaults;
  const selected = owned.filter((item) => selectedIds.includes(item.id));
  // The invite's main baby: the one in view if it's picked, otherwise the first picked.
  const baby = selected.find((item) => item.id === shown?.id) ?? selected[0] ?? shown;
  const also = selected.filter((item) => item.id !== baby?.id).map((item) => item.id);
  const name = selected.length ? formatList(selected.map((item) => item.name)) : (shown?.name ?? '');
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
      const { data } = await familyApi.createInvite(baby.id, role, trimmed, also);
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
      const { data } = await familyApi.createInvite(baby.id, role, undefined, also);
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
      {isOwner && owned.length > 1 && (
        <View className="gap-md">
          <Text variant="label-large" accessibilityRole="header">
            {t('inviteSheet.babies')}
          </Text>
          <ListGroup>
            {owned.map((item) => {
              const on = selectedIds.includes(item.id);
              return (
                <ListRow
                  key={item.id}
                  leading={<Avatar initials={babyInitial(item)} tone={babyTone(item, babies)} />}
                  title={item.name}
                  trailing={{ kind: 'toggle', checked: on }}
                  // At least one baby stays picked.
                  disabled={on && selectedIds.length === 1}
                  onPress={() => setPicked(on ? selectedIds.filter((id) => id !== item.id) : [...selectedIds, item.id])}
                />
              );
            })}
          </ListGroup>
        </View>
      )}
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
