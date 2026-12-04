import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { BirthdayField } from '@/components/family/birthday-field';
import { Banner } from '@/components/ui/banner';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { IconTile } from '@/components/ui/icon-tile';
import { InsightCard } from '@/components/ui/insight-card';
import { ListGroup, ListRow } from '@/components/ui/list-row';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { TextField } from '@/components/ui/text-field';
import { useToast } from '@/components/ui/toast';
import { refreshBabies } from '@/hooks/use-babies';
import { selectBaby, selectTwins, useCurrentBaby } from '@/hooks/use-current-baby';
import { refreshFamily, useFamily } from '@/hooks/use-family';
import { getDeviceLocale } from '@/i18n';
import { ApiError } from '@/lib/api';
import { formatList } from '@/lib/format';
import { onboardingApi } from '@/lib/onboarding/endpoints';

/**
 * Figma M4-13 "Add a baby": name, birthday and "Twins?", which links the new baby with one you can log for.
 * Twins share a birthday, so turning it on fills the twin's. After adding, the app shows the new baby, or both.
 */
export default function AddBabySheet() {
  const { t } = useTranslation('family');
  const { t: tCommon } = useTranslation();
  const toast = useToast();
  const { baby: shown, babies } = useCurrentBaby();
  // Only babies this account can log for can be linked (the API checks the same).
  const linkable = babies.filter((item) => item.role !== 'viewer');
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState<string | null>(null);
  const [twins, setTwins] = useState(false);
  const [twinId, setTwinId] = useState<string | null>(shown && shown.role !== 'viewer' ? shown.id : linkable[0]?.id ?? null);
  // Offer to share the new baby with the people already on the one in view (only its owner can).
  const ownsShown = shown?.role === 'owner';
  const family = useFamily(ownsShown ? shown?.id : undefined, false);
  const sharedWith = (family.members ?? []).filter((member) => member.role !== 'owner');
  const [share, setShare] = useState(true);
  const willShare = ownsShown && share && sharedWith.length > 0;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const twin = linkable.find((item) => item.id === twinId) ?? null;
  const trimmed = name.trim();

  const toggleTwins = () => {
    const next = !twins;
    setTwins(next);
    if (next && twin && !birthDate) setBirthDate(twin.birth_date);
  };

  const add = async () => {
    if (!trimmed || !birthDate || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { data } = await onboardingApi.createBaby({
        name: trimmed,
        birth_date: birthDate,
        timezone: getDeviceLocale().timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
        feeding_method: null,
        ...(twins && twin ? { twin_of: twin.id } : {}),
        ...(willShare && shown ? { share_from: shown.id } : {}),
      });
      refreshBabies();
      if (willShare) refreshFamily();
      if (data.twin_group) selectTwins(data.twin_group);
      else selectBaby(data.id);
      router.back();
      toast.show({ message: t('addBabyScreen.added', { name: data.name }) });
    } catch (e) {
      setError(e instanceof ApiError && (e.status === 403 || e.code === 'twin_not_found') ? t('addBabyScreen.twinNotAllowed') : t('addBabyScreen.failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet
      size="tall"
      title={t('addBabyScreen.heading')}
      subtitle={shown ? t('addBabyScreen.subtitle', { name: shown.name }) : t('addBabyScreen.subtitleFirst')}
      onClose={() => router.back()}
      actions={
        <>
          <Button label={trimmed ? t('addBabyScreen.add', { name: trimmed }) : t('addBabyScreen.addPlain')} loading={busy} disabled={!trimmed || !birthDate} onPress={() => void add()} />
          <Button label={tCommon('actions.cancel')} hierarchy="tertiary" size="medium" onPress={() => router.back()} />
        </>
      }>
      <TextField label={t('addBabyScreen.name')} placeholder={t('addBabyScreen.namePlaceholder')} value={name} onChangeText={setName} autoCapitalize="words" maxLength={100} />
      <BirthdayField label={t('addBabyScreen.birthday')} hint={t('addBabyScreen.birthdayHint')} value={birthDate} onChange={setBirthDate} />
      {twin && (
        <View className="gap-md">
          <ListGroup>
            <ListRow
              leading={<IconTile icon="family" tone="care" />}
              title={t('addBabyScreen.twins')}
              subtitle={trimmed ? t('addBabyScreen.twinsDetail', { name: trimmed, twin: twin.name }) : t('addBabyScreen.twinsDetailNoName', { twin: twin.name })}
              trailing={{ kind: 'toggle', checked: twins }}
              onPress={toggleTwins}
            />
          </ListGroup>
          {twins && linkable.length > 1 && linkable.length <= 3 && (
            <SegmentedControl
              label={t('addBabyScreen.twinOf')}
              value={twin.id}
              onChange={(id) => {
                setTwinId(id);
                const next = linkable.find((item) => item.id === id);
                if (next) setBirthDate(next.birth_date);
              }}
              options={linkable.map((item) => ({ value: item.id, label: item.name }))}
            />
          )}
          {twins && <InsightCard tone="care" icon="info" title={t('addBabyScreen.linkedTitle', { name: trimmed || t('addBabyScreen.namePlaceholder'), twin: twin.name })} body={t('addBabyScreen.linkedBody')} />}
        </View>
      )}
      {ownsShown && shown && sharedWith.length > 0 && (
        <ListGroup>
          <ListRow
            leading={<IconTile icon="share" tone="brand" />}
            title={t('addBabyScreen.share', { name: shown.name })}
            subtitle={
              trimmed
                ? t('addBabyScreen.shareDetail', { count: sharedWith.length, people: formatList(sharedWith.map((member) => member.name)), name: trimmed })
                : t('addBabyScreen.shareDetailNoName', { count: sharedWith.length, people: formatList(sharedWith.map((member) => member.name)) })
            }
            trailing={{ kind: 'toggle', checked: share }}
            onPress={() => setShare(!share)}
          />
        </ListGroup>
      )}
      {error && <Banner type="error" message={error} />}
    </BottomSheet>
  );
}
