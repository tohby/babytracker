import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { INVITE_CODE_LENGTH, normalizeInviteCode } from '@/lib/family';

/** V2-G05 Join with code (`Sheet content/Join with code`, Figma 526:9845): type the code from an invite message or email, then review it on the accept screen. */
export default function JoinSheet() {
  const { t } = useTranslation('family');
  const [code, setCode] = useState('');
  const [touched, setTouched] = useState(false);
  const normalized = normalizeInviteCode(code);
  const valid = normalized.length === INVITE_CODE_LENGTH;
  const go = () => {
    setTouched(true);
    if (valid) router.replace({ pathname: '/invite/[code]', params: { code: normalized } });
  };
  return (
    <BottomSheet title={t('join.title')} onClose={() => router.back()}>
      <View className="gap-lg">
        <Text variant="body-small" tone="secondary">
          {t('join.subtitle')}
        </Text>
        <TextField
          label={t('join.code')}
          placeholder={t('join.codePlaceholder')}
          value={code}
          onChangeText={setCode}
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="off"
          autoFocus
          maxLength={20}
          returnKeyType="go"
          onSubmitEditing={go}
          error={touched && !valid ? t('join.codeLength') : undefined}
        />
        <Button label={t('join.continue')} disabled={!normalized} onPress={go} />
      </View>
    </BottomSheet>
  );
}
