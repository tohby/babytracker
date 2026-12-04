import { useTranslation } from 'react-i18next';

import type { LogContext } from '@/components/log/use-log-context';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { formatList } from '@/lib/format';

const BOTH = '__both__';

/**
 * "Log for: Ada | Ben | Ada and Ben", shown only for twins (Figma M4-13: "Log for one or both from the switcher").
 * Hidden for a single baby, so their sheets are unchanged.
 */
export function LogTargetPicker({ context }: { context: LogContext }) {
  const { t } = useTranslation('log');
  const { twins, targetIds, setTargets, allowBoth } = context;
  if (twins.length < 2) return null;
  const value = targetIds.length > 1 ? BOTH : targetIds[0] ?? twins[0].id;
  const options = [
    ...twins.map((item) => ({ value: item.id, label: item.name })),
    // Named ("Ada and Ben"), not "Both": the nappy sheet already has a "Both" (wet and dirty).
    ...(allowBoth ? [{ value: BOTH, label: formatList(twins.map((item) => item.name)) }] : []),
  ];
  return (
    <SegmentedControl
      label={t('target.label')}
      value={value}
      onChange={(next) => setTargets(next === BOTH ? twins.map((item) => item.id) : [next])}
      options={options}
    />
  );
}
