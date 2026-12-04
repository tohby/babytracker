import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useUniwind } from 'uniwind';

import { BrowserPicker } from '@/components/onboarding/browser-picker';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { formatDate } from '@/lib/format';

/** "2026-04-12" from a local date. */
export function toBirthDate(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
}

/** Birth dates the API accepts: up to 6 years back, and a due date up to 30 days ahead. */
export function birthDateRange(now = new Date()) {
  return {
    minimum: new Date(now.getFullYear() - 6, now.getMonth(), now.getDate()),
    maximum: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 30),
  };
}

/** A birthday row that opens the platform date picker (inline spinner on iOS, dialog on Android, input on web). */
export function BirthdayField({ label, hint, value, onChange }: { label: string; hint?: string; value: string | null; onChange: (value: string) => void }) {
  const { t } = useTranslation();
  const { theme } = useUniwind();
  const [open, setOpen] = useState(false);
  const { minimum, maximum } = birthDateRange();
  const date = value ? new Date(`${value}T12:00:00`) : new Date();
  const show = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        mode: 'date', value: date, minimumDate: minimum, maximumDate: maximum,
        onChange: (event, picked) => { if (event.type === 'set' && picked) onChange(toBirthDate(picked)); },
      });
    } else {
      setOpen((current) => !current);
    }
  };
  return (
    <View className="gap-sm">
      <Text variant="label-large">{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityValue={value ? { text: formatDate(date, { day: 'numeric', month: 'long', year: 'numeric' }) } : undefined}
        onPress={show}
        className="min-h-control-lg flex-row items-center gap-md rounded-md border border-border-default bg-background-surface px-lg py-md active:bg-state-pressed-surface">
        <Text className="flex-1" variant="label-large" tone={value ? 'primary' : 'tertiary'}>
          {value ? formatDate(date, { day: 'numeric', month: 'long', year: 'numeric' }) : label}
        </Text>
        <Icon name="calendar" size={20} />
      </Pressable>
      {open && (Platform.OS === 'web'
        ? <BrowserPicker mode="date" value={value ?? ''} minimum={toBirthDate(minimum)} maximum={toBirthDate(maximum)} onChange={onChange} label={label} />
        : (
          <>
            <DateTimePicker
              mode="date"
              value={date}
              display="spinner"
              minimumDate={minimum}
              maximumDate={maximum}
              themeVariant={theme === 'dark' ? 'dark' : 'light'}
              onChange={(event, picked) => { if (event.type === 'set' && picked) onChange(toBirthDate(picked)); }}
            />
            <Button hierarchy="tertiary" size="medium" label={t('actions.done')} onPress={() => {
              if (!value) onChange(toBirthDate(date));
              setOpen(false);
            }} />
          </>
        ))}
      {!!hint && <Text variant="caption" tone="secondary">{hint}</Text>}
    </View>
  );
}
