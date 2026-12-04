<?php

use App\Models\Baby;
use App\Models\User;
use App\Notifications\CaregiverInvite;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;

/**
 * One invite for several babies (twins, siblings), sharing new babies with the same people, and removing
 * someone from the whole family.
 */
function family(): array
{
    [$owner, $tobi] = ownedBaby();
    $kemi = Baby::factory()->create(['name' => 'Kemi']);
    $kemi->users()->attach($owner, ['role' => Baby::ROLE_OWNER]);

    return [$owner, $tobi, $kemi];
}

function inviteFor(User $owner, Baby $baby, array $babyIds, array $extra = []): array
{
    Sanctum::actingAs($owner);

    return test()->postJson(route('api.v1.babies.invites.store', $baby), ['role' => 'caregiver', 'baby_ids' => $babyIds, ...$extra])
        ->assertCreated()->json('data');
}

describe('one invite for several babies', function () {
    test('lists every baby, main baby first, and shows on each baby', function () {
        [$owner, $tobi, $kemi] = family();

        $invite = inviteFor($owner, $tobi, [$kemi->id]);

        expect(collect($invite['babies'])->pluck('name')->all())->toBe(['Tobi', 'Kemi']);
        $this->getJson(route('api.v1.babies.invites.index', $kemi))->assertOk()->assertJsonPath('data.0.id', $invite['id']);
    });

    test('accepting joins every baby with the invite’s role', function () {
        [$owner, $tobi, $kemi] = family();
        $code = inviteFor($owner, $tobi, [$kemi->id])['code'];
        $sam = User::factory()->create();
        Sanctum::actingAs($sam);

        $this->getJson(route('api.v1.invites.show', $code))->assertOk()
            ->assertJsonPath('data.babies.1.name', 'Kemi')->assertJsonPath('data.already_member', false);
        $this->postJson(route('api.v1.invites.accept', $code))->assertOk()
            ->assertJsonPath('data.id', $tobi->id)->assertJsonCount(2, 'babies');

        expect($sam->babies()->pluck('baby_user.role', 'babies.id')->all())->toBe([$tobi->id => 'caregiver', $kemi->id => 'caregiver']);
    });

    test('someone already on one baby joins the other', function () {
        [$owner, $tobi, $kemi] = family();
        $sam = joinAs($tobi, Baby::ROLE_VIEWER);
        $code = inviteFor($owner, $tobi, [$kemi->id], ['email' => $sam->email])['code'];
        Sanctum::actingAs($sam);

        // Tobi changes too (viewer → caregiver), so the main baby leads the answer.
        $this->postJson(route('api.v1.invites.accept', $code))->assertOk()->assertJsonPath('data.id', $tobi->id)->assertJsonCount(2, 'babies');

        expect($sam->babies()->count())->toBe(2)
            ->and($tobi->users()->whereKey($sam->id)->value('baby_user.role'))->toBe('caregiver');
    });

    test('a viewer invite never lowers a caregiver', function () {
        [$owner, $tobi, $kemi] = family();
        $sam = joinAs($tobi, Baby::ROLE_CAREGIVER);
        Sanctum::actingAs($owner);
        $code = $this->postJson(route('api.v1.babies.invites.store', $tobi), ['role' => 'viewer', 'baby_ids' => [$kemi->id]])->assertCreated()->json('data.code');
        Sanctum::actingAs($sam);

        $this->postJson(route('api.v1.invites.accept', $code))->assertOk();

        expect($tobi->users()->whereKey($sam->id)->value('baby_user.role'))->toBe('caregiver')
            ->and($kemi->users()->whereKey($sam->id)->value('baby_user.role'))->toBe('viewer');
    });

    test('a viewer on every baby can still be invited as a caregiver', function () {
        [$owner, $tobi, $kemi] = family();
        $sam = joinAs($tobi, Baby::ROLE_VIEWER);
        $kemi->users()->attach($sam, ['role' => Baby::ROLE_VIEWER]);

        $code = inviteFor($owner, $tobi, [$kemi->id], ['email' => $sam->email])['code'];
        Sanctum::actingAs($sam);
        $this->getJson(route('api.v1.invites.show', $code))->assertJsonPath('data.already_member', false);
        $this->postJson(route('api.v1.invites.accept', $code))->assertOk()->assertJsonCount(2, 'babies');

        expect($sam->babies()->pluck('baby_user.role')->unique()->all())->toBe(['caregiver']);
    });

    test('someone on every baby is already a member', function () {
        [$owner, $tobi, $kemi] = family();
        $sam = joinAs($tobi, Baby::ROLE_CAREGIVER);
        $kemi->users()->attach($sam, ['role' => Baby::ROLE_CAREGIVER]);
        Sanctum::actingAs($owner);

        $this->postJson(route('api.v1.babies.invites.store', $tobi), ['role' => 'caregiver', 'email' => $sam->email, 'baby_ids' => [$kemi->id]])
            ->assertConflict()->assertJsonPath('code', 'already_member');
    });

    test('the email names every baby', function () {
        Notification::fake();
        [$owner, $tobi, $kemi] = family();

        inviteFor($owner, $tobi, [$kemi->id], ['email' => 'sam@example.com']);

        Notification::assertSentOnDemand(CaregiverInvite::class, function (CaregiverInvite $notification) {
            return $notification->toMail(new AnonymousNotifiable)->subject === 'Ada invited you to Tobi and Kemi’s logs on Nappa';
        });
    });

    test('re-inviting the same email updates the babies instead of making a second invite', function () {
        [$owner, $tobi, $kemi] = family();
        $first = inviteFor($owner, $tobi, [], ['email' => 'sam@example.com']);

        $this->postJson(route('api.v1.babies.invites.store', $tobi), ['role' => 'viewer', 'email' => 'sam@example.com', 'baby_ids' => [$kemi->id]])
            ->assertOk()->assertJsonPath('data.id', $first['id'])->assertJsonCount(2, 'data.babies');
    });

    test('cannot add a baby you can’t see, or one you don’t own', function () {
        [$owner, $tobi] = family();
        [, $stranger] = ownedBaby();
        $shared = Baby::factory()->create();
        $shared->users()->attach($owner, ['role' => Baby::ROLE_CAREGIVER]);
        Sanctum::actingAs($owner);

        $this->postJson(route('api.v1.babies.invites.store', $tobi), ['role' => 'caregiver', 'baby_ids' => [$stranger->id]])
            ->assertUnprocessable()->assertJsonPath('code', 'baby_not_found');
        $this->postJson(route('api.v1.babies.invites.store', $tobi), ['role' => 'caregiver', 'baby_ids' => [$shared->id]])
            ->assertForbidden();
    });

    test('cancelling from either baby stops the invite for both', function () {
        [$owner, $tobi, $kemi] = family();
        $invite = inviteFor($owner, $tobi, [$kemi->id]);

        $this->deleteJson(route('api.v1.babies.invites.destroy', [$kemi, $invite['id']]))->assertNoContent();

        $this->getJson(route('api.v1.babies.invites.index', $tobi))->assertJsonCount(0, 'data');
    });

    test('an invite whose main baby was deleted still works for the others', function () {
        [$owner, $tobi, $kemi] = family();
        $code = inviteFor($owner, $tobi, [$kemi->id])['code'];
        $tobi->delete();
        Sanctum::actingAs(User::factory()->create());

        $this->postJson(route('api.v1.invites.accept', $code))->assertOk()->assertJsonPath('data.id', $kemi->id);
    });
});

describe('sharing a new baby', function () {
    test('copies the caregivers and viewers of another baby, not its owner twice', function () {
        [$owner, $tobi] = family();
        $sam = joinAs($tobi, Baby::ROLE_CAREGIVER);
        $nan = joinAs($tobi, Baby::ROLE_VIEWER);
        Sanctum::actingAs($owner);

        $id = $this->postJson(route('api.v1.babies.store'), ['name' => 'Ayo', 'birth_date' => '2026-07-01', 'timezone' => 'Africa/Lagos', 'share_from' => $tobi->id])
            ->assertCreated()->json('data.id');

        expect(Baby::find($id)->users()->pluck('baby_user.role', 'users.id')->all())
            ->toBe([$owner->id => 'owner', $sam->id => 'caregiver', $nan->id => 'viewer']);
    });

    test('only the owner can share', function () {
        [, $tobi] = family();
        $sam = joinAs($tobi, Baby::ROLE_CAREGIVER);
        Sanctum::actingAs($sam);

        $this->postJson(route('api.v1.babies.store'), ['name' => 'Ayo', 'birth_date' => '2026-07-01', 'timezone' => 'Africa/Lagos', 'share_from' => $tobi->id])
            ->assertForbidden();
    });
});

describe('removing someone from the whole family', function () {
    test('members list which of the family’s babies each person is on', function () {
        [$owner, $tobi, $kemi] = family();
        $sam = joinAs($tobi, Baby::ROLE_CAREGIVER);
        $kemi->users()->attach($sam, ['role' => Baby::ROLE_CAREGIVER]);
        Sanctum::actingAs($owner);

        $members = collect($this->getJson(route('api.v1.babies.members.index', $tobi))->assertOk()->json('data'))->keyBy('id');

        expect($members[$sam->id]['baby_ids'])->toEqualCanonicalizing([$tobi->id, $kemi->id]);
    });

    test('family=1 removes them from every baby', function () {
        [$owner, $tobi, $kemi] = family();
        $sam = joinAs($tobi, Baby::ROLE_CAREGIVER);
        $kemi->users()->attach($sam, ['role' => Baby::ROLE_VIEWER]);
        Sanctum::actingAs($owner);

        $this->deleteJson(route('api.v1.babies.members.destroy', [$tobi, $sam]).'?family=1')->assertNoContent();

        expect($sam->babies()->count())->toBe(0)->and($owner->babies()->count())->toBe(2);
    });

    test('without it, only this baby', function () {
        [$owner, $tobi, $kemi] = family();
        $sam = joinAs($tobi, Baby::ROLE_CAREGIVER);
        $kemi->users()->attach($sam, ['role' => Baby::ROLE_CAREGIVER]);
        Sanctum::actingAs($owner);

        $this->deleteJson(route('api.v1.babies.members.destroy', [$tobi, $sam]))->assertNoContent();

        expect($sam->babies()->pluck('babies.id')->all())->toBe([$kemi->id]);
    });

    test('leaving with family=1 leaves every baby of that owner, not other families', function () {
        [, $tobi, $kemi] = family();
        [, $other] = ownedBaby();
        $sam = joinAs($tobi, Baby::ROLE_CAREGIVER);
        $kemi->users()->attach($sam, ['role' => Baby::ROLE_CAREGIVER]);
        $other->users()->attach($sam, ['role' => Baby::ROLE_CAREGIVER]);
        Sanctum::actingAs($sam);

        $this->deleteJson(route('api.v1.babies.members.destroy', [$tobi, $sam]).'?family=1')->assertNoContent();

        expect($sam->babies()->pluck('babies.id')->all())->toBe([$other->id]);
    });
});
