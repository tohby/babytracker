import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { LogTargetPicker } from '@/components/log/log-target-picker';
import type { LogContext } from '@/components/log/use-log-context';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { useLogStore, type NewEvent } from '@/data/log-store';
import { formatList, formatTime } from '@/lib/format';

/**
 * A log sheet (Figma "D · Logging"): tall Bottom sheet with Save (primary) and Cancel (tertiary). Saving adds the
 * event, closes the sheet and shows "<what> logged · time" with Undo, the safety net for one-tap logging.
 * With twins (`context`), it shows "Log for" and saves one entry per chosen baby; Undo removes them all.
 */
export function LogForm({
  title,
  subtitle,
  saveLabel,
  canSave = true,
  buildEvent,
  savedMessage,
  children,
  extraActions,
  size = 'tall',
  context,
}: {
  title: string;
  subtitle?: string;
  saveLabel: string;
  canSave?: boolean;
  /** Returns the event to save, or null to stay open. */
  buildEvent: () => NewEvent | null;
  /** Toast text; receives the saved time. */
  savedMessage: (time: string) => string;
  children: ReactNode;
  extraActions?: ReactNode;
  size?: 'compact' | 'tall';
  /** The sheet's log context; adds the twins "Log for" control and saves for each target. */
  context?: LogContext;
}) {
  const { t } = useTranslation();
  const { t: tLog } = useTranslation('log');
  const { add, remove } = useLogStore();
  const toast = useToast();
  const save = () => {
    const event = buildEvent();
    if (!event) return;
    const targets = context && context.targets.length > 1 ? context.targets : null;
    if (!targets) {
      const saved = add(event);
      router.back();
      toast.show({ message: savedMessage(formatTime(saved.startAt)), onUndo: () => remove(saved.id) });
      return;
    }
    // Separate entries (own ids) per twin, so each can be edited or deleted on its own later.
    const saved = targets.map((baby) => add({ ...event, babyId: baby.id }));
    router.back();
    toast.show({
      message: tLog('target.savedFor', { names: formatList(targets.map((baby) => baby.name)), time: formatTime(saved[0].startAt) }),
      onUndo: () => saved.forEach((item) => remove(item.id)),
    });
  };
  return (
    <BottomSheet
      size={size}
      title={title}
      subtitle={subtitle}
      onClose={() => router.back()}
      actions={
        <>
          {extraActions}
          <Button label={saveLabel} onPress={save} disabled={!canSave} />
          <Button label={t('actions.cancel')} hierarchy="tertiary" size="medium" onPress={() => router.back()} />
        </>
      }>
      {context && <LogTargetPicker context={context} />}
      {children}
    </BottomSheet>
  );
}
