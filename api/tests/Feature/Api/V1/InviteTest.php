<?php

use App\Models\Baby;
use App\Models\BabyInvite;
use App\Models\OnboardingProgress;
use App\Models\User;
use App\Notifications\CaregiverInvite;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;

/**
 * Sharing a baby: the owner makes an invite, someone else previews and accepts it by code.
 */
function ownedBaby(?User $owner = null): array
{
    $owner ??= User::factory()->create(['name' => 'Ada']);
    $baby = Baby::factory()->create(['name' => 'Tobi']);
    $baby->users()->attach($owner, ['role' => Baby::ROLE_OWNER]);

    return [$owner, $baby];
}

function joinAs(Baby $baby, string $role): User
{
    $user = User::factory()->create();
    $baby->users()->attach($user, ['role' => $role]);

    return $user;
}

describe('creating invites', function () {
    test('the owner gets a code and link that expire in 7 days', function () {
        [$owner, $baby] = ownedBaby();
        Sanctum::actingAs($owner);
        $this->freezeTime();

        $response = $this->postJson(route('api.v1.babies.invites.store', $baby), ['role' => 'caregiver'])
            ->assertCreated()
            ->assertJsonPath('data.role', 'caregiver')
            ->assertJsonPath('data.expires_at', now()->addDays(7)->toIso8601String());

        $code = $response->json('data.code');
        expect($code)->toMatch('/^[A-HJKMNP-TV-Z2-9]{10}$/')
            ->and($response->json('data.url'))->toEndWith('/invite/'.$code);

        $invite = BabyInvite::sole();
        expect($invite->code_hash)->toBe(hash('sha256', $code))
            ->and($invite->getRawOriginal('code'))->not->toBe($code);
    });

    test('rejects unknown roles, including owner', function (string $role) {
        [$owner, $baby] = ownedBaby();
        Sanctum::actingAs($owner);

        $this->postJson(route('api.v1.babies.invites.store', $baby), ['role' => $role])
            ->assertUnprocessable()
            ->assertJsonPath('code', 'validation_failed');
    })->with(['owner', 'admin', '']);

    test('caregivers and viewers cannot invite; strangers get 404', function () {
        [, $baby] = ownedBaby();

        Sanctum::actingAs(joinAs($baby, Baby::ROLE_CAREGIVER));
        $this->postJson(route('api.v1.babies.invites.store', $baby), ['role' => 'viewer'])->assertForbidden();

        Sanctum::actingAs(joinAs($baby, Baby::ROLE_VIEWER));
        $this->postJson(route('api.v1.babies.invites.store', $baby), ['role' => 'viewer'])->assertForbidden();

        Sanctum::actingAs(User::factory()->create());
        $this->postJson(route('api.v1.babies.invites.store', $baby), ['role' => 'viewer'])->assertNotFound();
    });

    test('caps open invites per baby', function () {
        [$owner, $baby] = ownedBaby();
        foreach (range(1, BabyInvite::MAX_OPEN) as $_) {
            BabyInvite::issue($baby, $owner, 'caregiver');
        }
        Sanctum::actingAs($owner);

        $this->postJson(route('api.v1.babies.invites.store', $baby), ['role' => 'caregiver'])
            ->assertConflict()
            ->assertJsonPath('code', 'invite_limit_reached');
    });

    test('lists only open invites, and cancelling one kills the code', function () {
        [$owner, $baby] = ownedBaby();
        $open = BabyInvite::issue($baby, $owner, 'caregiver');
        BabyInvite::issue($baby, $owner, 'viewer')->forceFill(['expires_at' => now()->subMinute()])->save();
        BabyInvite::issue($baby, $owner, 'viewer')->forceFill(['revoked_at' => now()])->save();
        Sanctum::actingAs($owner);

        $this->getJson(route('api.v1.babies.invites.index', $baby))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $open->id)
            ->assertJsonPath('data.0.code', $open->code);

        $this->deleteJson(route('api.v1.babies.invites.destroy', [$baby, $open->id]))->assertNoContent();

        Sanctum::actingAs(User::factory()->create());
        $this->getJson(route('api.v1.invites.show', $open->code))->assertNotFound()->assertJsonPath('code', 'invite_not_found');
    });

    test('cannot cancel another baby’s invite', function () {
        [$owner, $baby] = ownedBaby();
        [$otherOwner, $otherBaby] = ownedBaby(User::factory()->create());
        $theirs = BabyInvite::issue($otherBaby, $otherOwner, 'caregiver');
        Sanctum::actingAs($owner);

        $this->deleteJson(route('api.v1.babies.invites.destroy', [$baby, $theirs->id]))->assertNotFound();
        expect($theirs->fresh()->revoked_at)->toBeNull();
    });
});

describe('email invites', function () {
    test('sends the invite to the email, with the link and code', function () {
        Notification::fake();
        [$owner, $baby] = ownedBaby();
        Sanctum::actingAs($owner);

        $response = $this->postJson(route('api.v1.babies.invites.store', $baby), ['role' => 'viewer', 'email' => ' Grandma@Example.com '])
            ->assertCreated()
            ->assertJsonPath('data.email', 'grandma@example.com');

        Notification::assertSentTo(new AnonymousNotifiable, CaregiverInvite::class, function (CaregiverInvite $n, array $channels, AnonymousNotifiable $to) use ($response) {
            $mail = $n->toMail($to);
            $html = (string) $mail->render();

            return $to->routes['mail'] === 'grandma@example.com'
                && $mail->subject === 'Ada invited you to Tobi’s logs on Nappa'
                && str_contains($html, $response->json('data.url'))
                && str_contains($html, substr($response->json('data.code'), 5));
        });
    });

    test('inviting the same email again updates and resends the open invite', function () {
        Notification::fake();
        [$owner, $baby] = ownedBaby();
        Sanctum::actingAs($owner);

        $first = $this->postJson(route('api.v1.babies.invites.store', $baby), ['role' => 'viewer', 'email' => 'sam@example.com'])->assertCreated();
        $this->postJson(route('api.v1.babies.invites.store', $baby), ['role' => 'caregiver', 'email' => 'SAM@example.com'])
            ->assertOk()
            ->assertJsonPath('data.id', $first->json('data.id'))
            ->assertJsonPath('data.role', 'caregiver');

        expect(BabyInvite::count())->toBe(1);
        Notification::assertSentTimes(CaregiverInvite::class, 2);
    });

    test('refuses your own email, members’ emails and bad emails', function () {
        Notification::fake();
        [$owner, $baby] = ownedBaby();
        $member = joinAs($baby, Baby::ROLE_CAREGIVER);
        Sanctum::actingAs($owner);

        $this->postJson(route('api.v1.babies.invites.store', $baby), ['role' => 'viewer', 'email' => strtoupper($owner->email)])
            ->assertUnprocessable()->assertJsonPath('code', 'invite_self');
        $this->postJson(route('api.v1.babies.invites.store', $baby), ['role' => 'viewer', 'email' => $member->email])
            ->assertConflict()->assertJsonPath('code', 'already_member');
        $this->postJson(route('api.v1.babies.invites.store', $baby), ['role' => 'viewer', 'email' => 'not-an-email'])
            ->assertUnprocessable()->assertJsonPath('errors.email.0', 'email');

        Notification::assertNothingSent();
    });

    test('resend emails it again with a fresh 7 days; link invites have nothing to resend', function () {
        Notification::fake();
        [$owner, $baby] = ownedBaby();
        $emailed = BabyInvite::issue($baby, $owner, 'caregiver', 'sam@example.com');
        $link = BabyInvite::issue($baby, $owner, 'caregiver');
        Sanctum::actingAs($owner);
        $this->travel(3)->days();

        $this->postJson(route('api.v1.babies.invites.resend', [$baby, $emailed->id]))
            ->assertOk()
            ->assertJsonPath('data.expires_at', now()->addDays(7)->toIso8601String());
        $this->postJson(route('api.v1.babies.invites.resend', [$baby, $link->id]))
            ->assertUnprocessable()->assertJsonPath('code', 'invite_has_no_email');

        Notification::assertSentTimes(CaregiverInvite::class, 1);
    });

    test('link invites send no email', function () {
        Notification::fake();
        [$owner, $baby] = ownedBaby();
        Sanctum::actingAs($owner);

        $this->postJson(route('api.v1.babies.invites.store', $baby), ['role' => 'caregiver'])->assertCreated()->assertJsonPath('data.email', null);

        Notification::assertNothingSent();
    });
});

describe('previewing and accepting', function () {
    test('accepting finishes onboarding for someone who hasn’t added a baby', function () {
        [$owner, $baby] = ownedBaby();
        $invite = BabyInvite::issue($baby, $owner, 'caregiver');
        $newcomer = User::factory()->create();
        Sanctum::actingAs($newcomer);

        $this->postJson(route('api.v1.invites.accept', $invite->code))->assertOk();

        expect(OnboardingProgress::where('user_id', $newcomer->id)->value('completed_at'))->not->toBeNull();
        $this->getJson(route('api.v1.me'))->assertJsonPath('data.onboarding.completed', true);
    });

    test('shows who is inviting to which baby', function () {
        [$owner, $baby] = ownedBaby();
        $invite = BabyInvite::issue($baby, $owner, 'viewer');
        Sanctum::actingAs(User::factory()->create());

        $this->getJson(route('api.v1.invites.show', $invite->code))
            ->assertOk()
            ->assertJsonPath('data.baby.name', 'Tobi')
            ->assertJsonPath('data.invited_by.name', 'Ada')
            ->assertJsonPath('data.role', 'viewer')
            ->assertJsonPath('data.already_member', false);
    });

    test('codes are matched loosely: lower case, dashes and spaces are fine', function () {
        [$owner, $baby] = ownedBaby();
        $invite = BabyInvite::issue($baby, $owner, 'caregiver');
        $typed = strtolower(substr($invite->code, 0, 5)).' - '.strtolower(substr($invite->code, 5));
        Sanctum::actingAs(User::factory()->create());

        $this->getJson(route('api.v1.invites.show', $typed))->assertOk();
    });

    test('accepting joins the baby with the invite’s role and spends the invite', function () {
        [$owner, $baby] = ownedBaby();
        $invite = BabyInvite::issue($baby, $owner, 'caregiver');
        $partner = User::factory()->create();
        Sanctum::actingAs($partner);

        $this->postJson(route('api.v1.invites.accept', $invite->code))
            ->assertOk()
            ->assertJsonPath('data.id', $baby->id)
            ->assertJsonPath('data.role', 'caregiver');

        expect($partner->babies()->whereKey($baby->id)->value('baby_user.role'))->toBe('caregiver')
            ->and($invite->fresh()->accepted_by)->toBe($partner->id);

        Sanctum::actingAs(User::factory()->create());
        $this->postJson(route('api.v1.invites.accept', $invite->code))->assertStatus(410)->assertJsonPath('code', 'invite_used');
    });

    test('expired invites are refused', function () {
        [$owner, $baby] = ownedBaby();
        $invite = BabyInvite::issue($baby, $owner, 'caregiver');
        Sanctum::actingAs(User::factory()->create());
        $this->travel(BabyInvite::TTL_DAYS)->days();
        $this->travel(1)->minutes();

        $this->getJson(route('api.v1.invites.show', $invite->code))->assertStatus(410)->assertJsonPath('code', 'invite_expired');
        $this->postJson(route('api.v1.invites.accept', $invite->code))->assertStatus(410)->assertJsonPath('code', 'invite_expired');
    });

    test('unknown codes and deleted babies are not found', function () {
        [$owner, $baby] = ownedBaby();
        $invite = BabyInvite::issue($baby, $owner, 'caregiver');
        Sanctum::actingAs(User::factory()->create());

        $this->getJson(route('api.v1.invites.show', 'ABCDEFGHJK'))->assertNotFound()->assertJsonPath('code', 'invite_not_found');
        $this->getJson(route('api.v1.invites.show', 'short'))->assertNotFound()->assertJsonPath('code', 'invite_not_found');

        $baby->delete();
        $this->postJson(route('api.v1.invites.accept', $invite->code))->assertNotFound()->assertJsonPath('code', 'invite_not_found');
    });

    test('existing members get already_member and the invite stays usable', function () {
        [$owner, $baby] = ownedBaby();
        $invite = BabyInvite::issue($baby, $owner, 'viewer');
        Sanctum::actingAs($owner);

        $this->getJson(route('api.v1.invites.show', $invite->code))->assertJsonPath('data.already_member', true);
        $this->postJson(route('api.v1.invites.accept', $invite->code))
            ->assertConflict()
            ->assertJsonPath('code', 'already_member')
            ->assertJsonPath('baby_id', $baby->id);

        expect($baby->users()->whereKey($owner->id)->value('baby_user.role'))->toBe('owner')
            ->and($invite->fresh()->accepted_at)->toBeNull();
    });

    test('needs a signed-in account', function () {
        $this->getJson(route('api.v1.invites.show', 'ABCDEFGHJK'))->assertUnauthorized();
        $this->postJson(route('api.v1.invites.accept', 'ABCDEFGHJK'))->assertUnauthorized();
    });

    test('guessing codes is rate limited', function () {
        Sanctum::actingAs(User::factory()->create());

        foreach (range(1, 10) as $_) {
            $this->getJson(route('api.v1.invites.show', BabyInvite::generateCode()))->assertNotFound();
        }
        $this->getJson(route('api.v1.invites.show', BabyInvite::generateCode()))->assertTooManyRequests();
    });
});

describe('roles after joining', function () {
    test('viewers can read logs but not write them or edit the baby', function () {
        [, $baby] = ownedBaby();
        Sanctum::actingAs(joinAs($baby, Baby::ROLE_VIEWER));

        $this->getJson(route('api.v1.babies.events.index', $baby))->assertOk();
        $this->putJson(route('api.v1.babies.events.upsert', [$baby, (string) Str::uuid()]), [
            'mutation_id' => (string) Str::uuid(),
            'type' => 'nappy',
            'occurred_at' => now()->toIso8601String(),
            'ended_at' => null,
            'payload' => ['kind' => 'wet'],
            'note' => null,
            'deleted' => false,
        ])->assertForbidden();
        $this->patchJson(route('api.v1.babies.update', $baby), ['name' => 'Nope'])->assertForbidden();
    });
});

describe('members', function () {
    test('lists everyone on the baby, owner first', function () {
        [$owner, $baby] = ownedBaby();
        $this->travel(1)->minutes();
        $viewer = joinAs($baby, Baby::ROLE_VIEWER);
        Sanctum::actingAs($viewer);

        $this->getJson(route('api.v1.babies.members.index', $baby))
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $owner->id)
            ->assertJsonPath('data.0.role', 'owner')
            ->assertJsonPath('data.1.id', $viewer->id)
            ->assertJsonPath('data.1.role', 'viewer')
            ->assertJsonMissingPath('data.0.email');
    });

    test('the owner removes people; others can only leave', function () {
        [$owner, $baby] = ownedBaby();
        $caregiver = joinAs($baby, Baby::ROLE_CAREGIVER);
        $viewer = joinAs($baby, Baby::ROLE_VIEWER);

        Sanctum::actingAs($caregiver);
        $this->deleteJson(route('api.v1.babies.members.destroy', [$baby, $viewer]))->assertForbidden();

        Sanctum::actingAs($viewer);
        $this->deleteJson(route('api.v1.babies.members.destroy', [$baby, $viewer]))->assertNoContent();

        Sanctum::actingAs($owner);
        $this->deleteJson(route('api.v1.babies.members.destroy', [$baby, $caregiver]))->assertNoContent();
        $this->deleteJson(route('api.v1.babies.members.destroy', [$baby, $owner]))->assertConflict()->assertJsonPath('code', 'owner_cannot_leave');

        expect($baby->users()->pluck('users.id')->all())->toBe([$owner->id]);

        Sanctum::actingAs($caregiver);
        $this->getJson(route('api.v1.babies.show', $baby))->assertNotFound();
    });
});

test('old used, cancelled and expired invites are pruned after 30 days', function () {
    [$owner, $baby] = ownedBaby();
    $live = BabyInvite::issue($baby, $owner, 'caregiver');
    $recentlyUsed = BabyInvite::issue($baby, $owner, 'caregiver');
    $recentlyUsed->forceFill(['accepted_at' => now()->subDays(29)])->save();
    $oldExpired = BabyInvite::issue($baby, $owner, 'caregiver');
    $oldExpired->forceFill(['expires_at' => now()->subDays(31)])->save();
    $oldRevoked = BabyInvite::issue($baby, $owner, 'caregiver');
    $oldRevoked->forceFill(['revoked_at' => now()->subDays(31)])->save();

    $this->artisan('model:prune', ['--model' => [BabyInvite::class]])->assertSuccessful();

    expect(BabyInvite::pluck('id')->sort()->values()->all())->toBe(collect([$live->id, $recentlyUsed->id])->sort()->values()->all());
});

test('the invite web page opens the app with the code and names nobody', function () {
    [$owner, $baby] = ownedBaby();
    $invite = BabyInvite::issue($baby, $owner, 'caregiver');

    $this->get('/invite/'.strtolower($invite->code))
        ->assertOk()
        ->assertSee('nappa://invite/'.$invite->code, false)
        ->assertDontSee('Tobi')
        ->assertDontSee('Ada')
        ->assertHeader('Cache-Control', 'no-store, private');

    $this->get('/invite/short')->assertNotFound();
});
