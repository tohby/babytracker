<?php

namespace App\Http\Controllers;

use Illuminate\Http\Response;
use Illuminate\Support\Str;

/**
 * Public pages the App Store and Play Store link to: /privacy, /terms and /support.
 * Each document is Markdown in lang/{locale}/legal/{page}.md, so it is translated with the rest of the API text.
 */
class PublicPageController extends Controller
{
    public const PAGES = ['privacy', 'terms', 'support'];

    public function show(string $page): Response
    {
        abort_unless(in_array($page, self::PAGES, true), 404);

        $version = match ($page) {
            'privacy' => config('nappa.privacy_policy_version'),
            'terms' => config('nappa.legal.terms_version'),
            default => null,
        };

        return response()->view('pages.document', [
            'page' => $page,
            'title' => __("pages.{$page}.title"),
            'version' => $version,
            'body' => Str::markdown($this->document($page), [
                'html_input' => 'escape',
                'allow_unsafe_links' => false,
            ]),
        ])->header('Cache-Control', 'public, max-age=3600');
    }

    /** The document in the request's language, else the fallback language, with company and contact details filled in. */
    private function document(string $page): string
    {
        $path = collect([app()->getLocale(), config('app.fallback_locale')])
            ->map(fn (string $locale) => lang_path("{$locale}/legal/{$page}.md"))
            ->first(fn (string $path) => is_file($path));

        abort_if($path === null, 404);

        return strtr((string) file_get_contents($path), [
            ':company' => (string) config('nappa.legal.company'),
            ':contact_email' => (string) config('nappa.legal.contact_email'),
        ]);
    }
}
