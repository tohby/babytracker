<?php

namespace App\Support;

use Illuminate\Http\Request;

/**
 * Matches BCP 47 tags from devices (`en-GB`, `fr_CA`, `zh-Hant-TW`) to a language
 * the API has text for (`config('nappa.locales')`), falling back to `app.fallback_locale`.
 */
class Locales
{
    /** Same shape the request validators accept for `locale`. */
    public const PATTERN = '/^[A-Za-z]{2,3}([-_][A-Za-z0-9]{2,8})*$/';

    /** Chinese regions that write Traditional characters when the tag names no script. */
    private const TRADITIONAL_CHINESE_REGIONS = ['TW', 'HK', 'MO'];

    /** @return list<string> */
    public static function supported(): array
    {
        return array_values(config('nappa.locales', ['en']));
    }

    public static function fallback(): string
    {
        return (string) config('app.fallback_locale', 'en');
    }

    /** The supported locale for a tag, or the fallback when there is none. */
    public static function resolve(?string $tag): string
    {
        return self::match($tag) ?? self::fallback();
    }

    /** The supported locale for a tag, or null when the language isn't supported. */
    public static function match(?string $tag): ?string
    {
        if ($tag === null || ! preg_match(self::PATTERN, $tag)) {
            return null;
        }

        $parts = explode('-', str_replace('_', '-', $tag));
        $language = strtolower($parts[0]);
        $script = null;
        $region = null;
        foreach (array_slice($parts, 1) as $part) {
            if ($script === null && $region === null && strlen($part) === 4 && ctype_alpha($part)) {
                $script = ucfirst(strtolower($part));
            } elseif ($region === null && (strlen($part) === 2 || (strlen($part) === 3 && ctype_digit($part)))) {
                $region = strtoupper($part);
            }
        }

        if ($language === 'zh') {
            $script ??= in_array($region, self::TRADITIONAL_CHINESE_REGIONS, true) ? 'Hant' : 'Hans';
        }

        $candidates = array_filter([
            $script !== null ? "{$language}-{$script}" : null,
            $region !== null ? "{$language}-{$region}" : null,
            $language,
        ]);

        $supported = self::supported();
        foreach ($candidates as $candidate) {
            foreach ($supported as $locale) {
                if (strcasecmp($locale, $candidate) === 0) {
                    return $locale;
                }
            }
        }

        return null;
    }

    /** The first of the request's Accept-Language preferences we support, in q order. */
    public static function fromRequest(Request $request): ?string
    {
        foreach (self::preferences($request) as $tag) {
            if (($locale = self::match($tag)) !== null) {
                return $locale;
            }
        }

        return null;
    }

    /** The request's most preferred valid tag as sent (`fr-CA`), kept on the user for later languages. */
    public static function preferredTag(Request $request): ?string
    {
        return self::preferences($request)[0] ?? null;
    }

    /** @return list<string> */
    private static function preferences(Request $request): array
    {
        if (! $request->headers->has('Accept-Language')) {
            return [];
        }

        // Symfony orders by q and turns `fr-CA` into `fr_CA`; put the hyphen back.
        $tags = array_map(fn (string $tag) => str_replace('_', '-', $tag), $request->getLanguages());

        return array_values(array_filter(
            $tags,
            fn (string $tag) => strlen($tag) <= 35 && preg_match(self::PATTERN, $tag) === 1,
        ));
    }
}
