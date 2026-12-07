import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Avatar } from '@/components/ui/avatar';
import { Banner } from '@/components/ui/banner';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { InsightCard } from '@/components/ui/insight-card';
import { ListGroup, ListRow } from '@/components/ui/list-row';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { useToast } from '@/components/ui/toast';
import { refreshBabies } from '@/hooks/use-babies';
import { selectBaby, useCurrentBaby } from '@/hooks/use-current-baby';
import { babyInitial, babyTone } from '@/lib/baby-tone';
import { formatList } from '@/lib/format';
import { onboardingApi } from '@/lib/onboarding/endpoints';

/**
 * V2-G08 Twins (`Sheet content/Twins` in a Tall Bottom sheet, Figma 526:10089): who is linked, and a way to unlink them. Unlinking only stops showing and logging them together;
 * every log stays with its baby. Two twins unlink as a pair; with triplets you pick who leaves the group.
 */
export default function TwinsSheet() {
  const { t } = useTranslation('family');
  const { t: tCommon } = useTranslation();
  const toast = useToast();
  const { baby, babies, twins } = useCurrentBaby();
  // The API needs edit rights on the baby being unlinked, so viewers can't.
  const unlinkable = twins.filter((item) => item.role !== 'viewer');
  const pair = twins.length === 2;
  const [targetId, setTargetId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Chosen at render time: babies may still be loading on the first render. Defaults to the baby in view.
  const target = unlinkable.find((item) => item.id === targetId) ?? unlinkable.find((item) => item.id === baby?.id) ?? unlinkable[0] ?? null;
  const names = formatList(twins.map((item) => item.name));

  const unlink = async () => {
    if (!target || busy) return;
    setBusy(true);
    setError(null);
    try {
      await onboardingApi.unlinkTwin(target.id);
      refreshBabies();
      // Leave "Both" mode: show the baby that was in view, or the one just unlinked.
      selectBaby(baby && (pair || baby.id === target.id) ? baby.id : target.id);
      setConfirming(false);
      router.back();
      toast.show({ message: pair ? t('twinsScreen.donePair', { names }) : t('twinsScreen.doneOne', { name: target.name }) });
    } catch {
      setConfirming(false);
      setError(t('twinsScreen.failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet
      size="tall"
      title={t('twinsScreen.heading')}
      subtitle={t('twinsScreen.subtitle', { names })}
      onClose={() => router.back()}
      actions={
        <>
          {target && (
            <Button
              hierarchy="destructive"
              label={pair ? t('twinsScreen.unlinkPair') : t('twinsScreen.unlinkOne', { name: target.name })}
              onPress={() => setConfirming(true)}
            />
          )}
          <Button label={tCommon('actions.done')} hierarchy="tertiary" size="medium" onPress={() => router.back()} />
        </>
      }>
      <ListGroup>
        {twins.map((item) => (
          <ListRow key={item.id} leading={<Avatar initials={babyInitial(item)} tone={babyTone(item, babies)} />} title={item.name} />
        ))}
      </ListGroup>
      {!pair && target && unlinkable.length > 1 && (
        <SegmentedControl
          label={t('twinsScreen.whoLabel')}
          value={target.id}
          onChange={setTargetId}
          options={unlinkable.map((item) => ({ value: item.id, label: item.name }))}
        />
      )}
      <InsightCard tone="care" icon="info" title={t('twinsScreen.logsTitle')} body={t('twinsScreen.logsBody')} />
      {!target && <Banner type="info" message={t('twinsScreen.viewerNote')} />}
      {error && <Banner type="error" message={error} />}
      <Dialog
        visible={confirming}
        tone="destructive"
        title={pair ? t('twinsScreen.confirmPairTitle', { names }) : t('twinsScreen.confirmOneTitle', { name: target?.name ?? '' })}
        body={pair ? t('twinsScreen.confirmPairBody') : t('twinsScreen.confirmOneBody', { name: target?.name ?? '' })}
        confirmLabel={t('twinsScreen.confirm')}
        cancelLabel={t('twinsScreen.keep')}
        confirming={busy}
        onConfirm={() => void unlink()}
        onCancel={() => setConfirming(false)}
      />
    </BottomSheet>
  );
}
