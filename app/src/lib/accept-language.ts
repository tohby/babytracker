import { getLocales } from 'expo-localization';

/** The most languages we send; the server only needs the first few to pick one. */
const MAX_TAGS = 5;

/**
 * Builds an `Accept-Language` header from the device's preferred language tags, most
 * preferred first: `fr-CA, en-GB;q=0.9, en;q=0.8`. The API picks the first it has text for
 * and stores the first tag on the user, so mail and push reach them in their language.
 */
export function buildAcceptLanguage(tags: readonly (string | null | undefined)[]): string | null {
  const unique = [...new Set(tags.filter((tag): tag is string => !!tag && /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(tag)))];
  const picked = unique.slice(0, MAX_TAGS);
  if (picked.length === 0) return null;
  return picked.map((tag, i) => (i === 0 ? tag : `${tag};q=${(1 - i / 10).toFixed(1)}`)).join(', ');
}

/** The header for the device's current languages. Read per request, so a language change applies at once. */
export function deviceAcceptLanguage(): string | null {
  try {
    return buildAcceptLanguage(getLocales().map((locale) => locale.languageTag));
  } catch {
    return null;
  }
}
