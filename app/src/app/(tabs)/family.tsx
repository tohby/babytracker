import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Share, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useLogContext } from '@/components/log/use-log-context';
import { TabScreen } from '@/components/screen';
import { BabyProfileCard } from '@/components/tracking/baby-profile-card';
import { FamilyMemberRow } from '@/components/tracking/family-member-row';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Header } from '@/components/ui/header';
import { IconTile } from '@/components/ui/icon-tile';
import { ListGroup, ListRow } from '@/components/ui/list-row';
import { Text } from '@/components/ui/text';
import { useToast } from '@/components/ui/toast';
import { refreshBabies } from '@/hooks/use-babies';
import { useCurrentBaby } from '@/hooks/use-current-baby';
import { familyErrorMessage, useFamily } from '@/hooks/use-family';
import { useFormatPrefs } from '@/hooks/use-format-prefs';
import { useSession } from '@/hooks/use-session';
import { ageLabel } from '@/lib/age-label';
import { familyApi, formatInviteCode, type BabyInvite, type BabyMember } from '@/lib/family';
import { formatDate, formatList } from '@/lib/format';

type Confirm = { kind: 'cancel'; invite: BabyInvite } | { kind: 'remove'; member: BabyMember } | { kind: 'leave' };

const initial = (text: string) => text.trim().slice(0, 1).toUpperCase();

/**
 * V2-G01 Family: the baby, everyone on its logs, invites still waiting (G03 pending rows), and the
 * way in to invite (G02) or join with a code. Only the owner invites and removes; others can leave.
 */
export default function FamilyScreen() {
  const { t } = useTranslation('family');
  const { user } = useSession();
  const { baby, name, events } = useLogContext();
  const { babies, twins } = useCurrentBaby();
  // Removing or leaving covers every baby of this owner the person is on; dialogs name them all.
  const namesOf = (ids: readonly string[] | undefined) => {
    const known = babies.filter((item) => ids?.includes(item.id));
    return known.length ? formatList(known.map((item) => item.name)) : name;
  };
  const { prefs } = useFormatPrefs();
  const toast = useToast();
  const isOwner = (baby?.role ?? 'owner') === 'owner';
  const family = useFamily(baby?.id, isOwner);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [working, setWorking] = useState(false);
  const pending = events.filter((e) => e.pendingSync).length;
  const me = user?.name ?? user?.email ?? '';
  const roleLabel = (role: string) => t(role === 'owner' ? 'owner' : role === 'viewer' ? 'viewer' : 'caregiver');
  const shortDate = (iso: string) => formatDate(iso, { day: 'numeric', month: 'short' });

  const resend = async (invite: BabyInvite) => {
    if (!baby) return;
    try {
      await familyApi.resendInvite(baby.id, invite.id);
      toast.show({ message: t('resent', { email: invite.email ?? '' }) });
      family.reload();
    } catch (e) {
      toast.show({ message: familyErrorMessage(t, e, name) });
    }
  };

  const shareAgain = (invite: BabyInvite) =>
    void Share.share({ message: t('inviteSheet.shareMessage', { name, url: invite.url, code: formatInviteCode(invite.code) }) }).catch(() => {});

  const runConfirm = async () => {
    if (!baby || !confirm || !user) return;
    setWorking(true);
    try {
      if (confirm.kind === 'cancel') {
        await familyApi.cancelInvite(baby.id, confirm.invite.id);
        toast.show({ message: t('cancelInvite.done') });
        family.reload();
      } else if (confirm.kind === 'remove') {
        await familyApi.removeMember(baby.id, confirm.member.id, true);
        toast.show({ message: t('removeMember.done', { member: confirm.member.name }) });
        family.reload();
      } else {
        await familyApi.removeMember(baby.id, user.id, true);
        toast.show({ message: t('leaveDialog.done', { name: leaving }) });
        refreshBabies();
      }
      setConfirm(null);
    } catch (e) {
      setConfirm(null);
      toast.show({ message: familyErrorMessage(t, e, name) });
    } finally {
      setWorking(false);
    }
  };

  // Until the list loads (or offline), show just you, as before family sharing.
  const members = family.members ?? (user ? [{ id: user.id, name: me, avatar_url: user.avatar_url ?? null, role: baby?.role ?? 'owner', joined_at: null } as BabyMember] : []);
  const leaving = namesOf(members.find((member) => member.id === user?.id)?.baby_ids);

  return (
    <TabScreen>
      <Header type="large-title" title={t('title')} eyebrow={t('subtitle', { name })} />
      <View className="flex-row items-center justify-between">
        <Text variant="heading" accessibilityRole="header">
          {t('babies')}
        </Text>
        <Pressable accessibilityRole="button" hitSlop={12} onPress={() => router.push('/family/add-baby')}>
          <Text variant="button-small" tone="link">
            {t('addBaby')}
          </Text>
        </Pressable>
      </View>
      {baby && (
        <BabyProfileCard
          name={baby.name}
          initials={initial(baby.name)}
          age={t('age', { age: ageLabel(baby.birth_date), date: shortDate(baby.birth_date) })}
          units={[t(`units.${prefs.volumeUnit}`), t(`units.${prefs.weightUnit}`), t(prefs.hour12 === false ? 'units.h24' : 'units.h12')]}
          onEdit={() => router.push('/child-switcher')}
        />
      )}
      {twins.length > 0 && (
        <ListGroup>
          <ListRow
            leading={<IconTile icon="family" tone="care" />}
            title={t('twinsRow.title')}
            subtitle={t('twinsRow.detail', { names: formatList(twins.map((item) => item.name)) })}
            trailing={{ kind: 'chevron' }}
            onPress={() => router.push('/family/twins')}
          />
        </ListGroup>
      )}
      {baby?.role === 'viewer' && <Banner type="info" message={t('viewerBanner', { name })} />}
      <Text variant="heading" accessibilityRole="header">
        {t('caregivers')}
      </Text>
      {family.failed && <Banner type="offline" message={t('membersFailed', { name })} action={t('retry')} onAction={family.reload} />}
      <ListGroup>
        {members.map((member) => {
          const isMe = member.id === user?.id;
          const label = isMe ? t('you', { name: member.name || me }) : member.name;
          return (
            <FamilyMemberRow
              key={member.id}
              status="active"
              name={label}
              initials={initial(member.name || me)}
              detail={member.role === 'owner' ? t('ownerDetail', { name }) : member.joined_at ? t('joinedDetail', { date: shortDate(member.joined_at) }) : roleLabel(member.role)}
              role={roleLabel(member.role)}
              photo={member.avatar_url ? { uri: member.avatar_url } : undefined}
              onPress={isOwner && !isMe && member.role !== 'owner' ? () => setConfirm({ kind: 'remove', member }) : undefined}
            />
          );
        })}
      </ListGroup>
      {isOwner && family.invites.length > 0 && (
        <>
          <Text variant="heading" accessibilityRole="header">
            {t('pendingInvites')}
          </Text>
          <ListGroup>
            {family.invites.map((invite) => (
              <FamilyMemberRow
                key={invite.id}
                status="pending"
                email={invite.email ?? t('pendingLink')}
                initials={invite.email ? initial(invite.email) : '#'}
                detail={
                  (invite.babies?.length ?? 0) > 1
                    ? t('pendingDetailBabies', { names: formatList(invite.babies!.map((item) => item.name)), role: roleLabel(invite.role), date: shortDate(invite.expires_at) })
                    : t('pendingDetail', { role: roleLabel(invite.role), date: shortDate(invite.expires_at) })
                }
                resendLabel={invite.email ? t('resend') : t('shareAgain')}
                onResend={() => (invite.email ? void resend(invite) : shareAgain(invite))}
                onPress={() => setConfirm({ kind: 'cancel', invite })}
                accessibilityHint={t('cancelInvite.confirm')}
              />
            ))}
          </ListGroup>
        </>
      )}
      {isOwner && <Button hierarchy="secondary" label={t('invite')} onPress={() => router.push('/family/invite')} />}
      <ListGroup>
        <ListRow leading={<IconTile icon="cloud-check" tone="brand" />} title={t('sync')} subtitle={pending ? t('syncDetail', { count: pending }) : t('syncDetailNone')} trailing={{ kind: 'chevron' }} onPress={() => router.push('/sync')} />
        <ListRow leading={<IconTile icon="timeline" tone="neutral" />} title={t('activity')} subtitle={t('activityDetail')} trailing={{ kind: 'chevron' }} onPress={() => router.push('/timeline')} />
      </ListGroup>
      <View className="items-center gap-lg">
        <Pressable accessibilityRole="button" hitSlop={12} onPress={() => router.push('/family/join')}>
          <Text variant="button-small" tone="link">
            {t('joinWithCode')}
          </Text>
        </Pressable>
        {baby && !isOwner && (
          <Pressable accessibilityRole="button" hitSlop={12} onPress={() => setConfirm({ kind: 'leave' })}>
            <Text variant="button-small" tone="error">
              {t('leave', { name: leaving })}
            </Text>
          </Pressable>
        )}
      </View>
      <Dialog
        visible={confirm !== null}
        tone="destructive"
        title={
          confirm?.kind === 'cancel' ? t('cancelInvite.title') : confirm?.kind === 'remove' ? t('removeMember.title', { member: confirm.member.name }) : t('leaveDialog.title', { name: leaving })
        }
        body={
          confirm?.kind === 'cancel'
            ? confirm.invite.email
              ? t('cancelInvite.bodyEmail', { email: confirm.invite.email })
              : t('cancelInvite.bodyLink')
            : confirm?.kind === 'remove'
              ? t('removeMember.body', { name: namesOf(confirm.member.baby_ids) })
              : t('leaveDialog.body', { name: leaving })
        }
        confirmLabel={confirm?.kind === 'cancel' ? t('cancelInvite.confirm') : confirm?.kind === 'remove' ? t('removeMember.confirm') : t('leaveDialog.confirm')}
        cancelLabel={confirm?.kind === 'cancel' ? t('cancelInvite.keep') : confirm?.kind === 'remove' ? t('removeMember.cancel') : t('leaveDialog.cancel')}
        confirming={working}
        onConfirm={() => void runConfirm()}
        onCancel={() => setConfirm(null)}
      />
    </TabScreen>
  );
}
