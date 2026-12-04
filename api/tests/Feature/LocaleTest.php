<?php

use App\Models\Baby;
use App\Models\User;
use App\Notifications\CaregiverInvite;
use App\Support\Locales;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;

/**
 * Language: the API answers in the caller's Accept-Language, keeps users.locale in step with
 * the device, and sends mail in the recipient's language.
 */
function withLocales(array $locales): void
{
    config(['nappa.locales' => $locales]);
}

describe('matching device tags to supported languages', function () {
    test('falls back to English while English is the only language', function () {
        expect(Locales::resolve('en-GB'))->toBe('en')
            ->and(Locales::resolve('fr-CA'))->toBe('en')
            ->and(Locales::match('fr-CA'))->toBeNull()
            ->and(Locales::resolve(null))->toBe('en');
    });

    test('matches by language, region and Chinese script', function (string $tag, ?string $expected) {
        withLocales(['en', 'fr', 'de', 'zh-Hans', 'zh-Hant']);

        expect(Locales::match($tag))->toBe($expected);
    })->with([
        ['en_US', 'en'],
        ['fr-CA', 'fr'],
        ['DE-at', 'de'],
        ['zh', 'zh-Hans'],
        ['zh-CN', 'zh-Hans'],
        ['zh-TW', 'zh-Hant'],
        ['zh-HK', 'zh-Hant'],
        ['zh-Hant-SG', 'zh-Hant'],
        ['zh-Hans-HK', 'zh-Hans'],
        ['es-419', null],
        ['not a tag', null],
    ]);

    test('a regional locale wins over the bare language when we have one', function () {
        withLocales(['en', 'pt', 'pt-BR']);

        expect(Locales::match('pt-BR'))->toBe('pt-BR')
            ->and(Locales::match('pt-PT'))->toBe('pt');
    });

    test('a user prefers the language their device tag matches', function () {
        withLocales(['en', 'fr']);

        expect(User::factory()->make(['locale' => 'fr-CA'])->preferredLocale())->toBe('fr')
            ->and(User::factory()->make(['locale' => null])->preferredLocale())->toBe('en');
    });
});

describe('Accept-Language', function () {
    test('pages answer in the first supported language, in q order', function () {
        withLocales(['en', 'fr']);

        $this->get('/invite/ABCDEFGHJK', ['Accept-Language' => 'ja-JP, fr-CA;q=0.8, en;q=0.5'])
            ->assertOk()
            ->assertSee('<html lang="fr">', false);
    });

    test('unsupported or missing languages fall back to English', function () {
        $this->get('/invite/ABCDEFGHJK', ['Accept-Language' => 'ja-JP'])->assertSee('<html lang="en">', false);
        $this->get('/invite/ABCDEFGHJK')->assertSee('<html lang="en">', false);
    });

    test('a signed-in app request stores the device language on the user', function () {
        $user = User::factory()->create(['locale' => 'en-GB']);
        $token = apiSignIn($user)['access_token'];

        $this->getJson(route('api.v1.me'), [...bearer($token), 'Accept-Language' => 'fr-CA, en;q=0.8'])->assertOk();

        expect($user->fresh()->locale)->toBe('fr-CA');
    });

    test('a request without the header leaves the stored language alone', function () {
        $user = User::factory()->create(['locale' => 'en-GB']);
        $token = apiSignIn($user)['access_token'];

        // Symfony's test requests add `Accept-Language: en-us` by default; an empty one stands for none.
        $this->getJson(route('api.v1.me'), [...bearer($token), 'Accept-Language' => ''])->assertOk();

        expect($user->fresh()->locale)->toBe('en-GB');
    });

    test('deleting the account with the header does not bring the user back', function () {
        $user = User::factory()->create(['locale' => 'en-GB']);
        $token = apiSignIn($user)['access_token'];

        $this->deleteJson(route('api.v1.me.destroy'), ['password' => 'password'], [...bearer($token), 'Accept-Language' => 'fr-CA'])
            ->assertNoContent();

        expect(User::find($user->id))->toBeNull();
    });
});

describe('email language', function () {
    function inviteByEmail(User $owner, string $email): void
    {
        $baby = Baby::factory()->create();
        $baby->users()->attach($owner, ['role' => Baby::ROLE_OWNER]);
        Sanctum::actingAs($owner);

        test()->postJson(route('api.v1.babies.invites.store', $baby), ['role' => 'caregiver', 'email' => $email])->assertCreated();
    }

    test('an invite goes out in the invitee’s language when they already use Nappa', function () {
        withLocales(['en', 'fr', 'de']);
        Notification::fake();
        User::factory()->create(['email' => 'oma@example.com', 'locale' => 'de-AT']);

        inviteByEmail(User::factory()->create(['locale' => 'fr-FR']), 'oma@example.com');

        Notification::assertSentOnDemand(CaregiverInvite::class, fn ($notification) => $notification->locale === 'de');
    });

    test('otherwise it goes out in the inviter’s language', function () {
        withLocales(['en', 'fr']);
        Notification::fake();

        inviteByEmail(User::factory()->create(['locale' => 'fr-FR']), 'new@example.com');

        Notification::assertSentOnDemand(CaregiverInvite::class, fn ($notification) => $notification->locale === 'fr');
    });
});
