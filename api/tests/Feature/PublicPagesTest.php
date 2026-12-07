<?php

/**
 * /privacy, /terms and /support: the URLs the App Store, Play Store, app and emails link to.
 */
beforeEach(function () {
    config([
        'nappa.legal.company' => 'madebyidia',
        'nappa.legal.contact_email' => 'help@nappa.example',
        'nappa.privacy_policy_version' => '2026-11',
        'nappa.legal.terms_version' => '2026-12',
    ]);
});

test('each page is public and fills in the company and contact address', function (string $page, string $heading) {
    $this->get("/{$page}")
        ->assertOk()
        ->assertHeader('Cache-Control', 'max-age=3600, public')
        ->assertSee("<h1>{$heading}</h1>", false)
        ->assertSee('href="mailto:help@nappa.example"', false)
        ->assertSee('madebyidia')
        ->assertDontSee(':contact_email')
        ->assertDontSee(':company');
})->with([
    ['privacy', 'Privacy policy'],
    ['terms', 'Terms of use'],
    ['support', 'Help and support'],
]);

test('the privacy policy shows the version users consent to', function () {
    $this->get('/privacy')->assertSee('Version 2026-11');
});

test('the terms say Nappa is not medical advice', function () {
    $this->get('/terms')->assertSee('not medical advice');
});

test('a language without its own documents gets English', function () {
    $this->withHeader('Accept-Language', 'fr-FR')->get('/privacy')->assertOk()->assertSee('Privacy policy');
});

test('emails link to the privacy and support pages by default', function () {
    expect(config('nappa.emails.privacy_url'))->toEndWith('/privacy')
        ->and(config('nappa.emails.help_url'))->toEndWith('/support');
});
