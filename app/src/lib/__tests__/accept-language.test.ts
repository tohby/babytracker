import { buildAcceptLanguage } from '@/lib/accept-language';

describe('buildAcceptLanguage', () => {
  it('lists the device languages in order with falling q values', () => {
    expect(buildAcceptLanguage(['fr-CA', 'en-GB', 'en'])).toBe('fr-CA, en-GB;q=0.9, en;q=0.8');
  });

  it('drops duplicates and anything that is not a language tag', () => {
    expect(buildAcceptLanguage(['de-AT', 'de-AT', '', null, 'not a tag', 'zh-Hant-TW'])).toBe('de-AT, zh-Hant-TW;q=0.9');
  });

  it('sends at most five languages', () => {
    expect(buildAcceptLanguage(['a1', 'en', 'fr', 'de', 'es', 'it', 'pt'])).toBe('en, fr;q=0.9, de;q=0.8, es;q=0.7, it;q=0.6');
  });

  it('sends nothing when the device gives no usable tag', () => {
    expect(buildAcceptLanguage([])).toBeNull();
    expect(buildAcceptLanguage([undefined])).toBeNull();
  });
});
