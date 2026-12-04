<?php

use App\Models\Baby;
use App\Models\BabyEvent;
use App\Models\User;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;

function babyFor(User $user, string $role = Baby::ROLE_OWNER, array $attributes = []): Baby
{
    $baby = Baby::factory()->create($attributes);
    $baby->users()->attach($user, ['role' => $role]);

    return $baby;
}

test('returns 401 without a token', function () {
    $this->getJson(route('api.v1.babies.index'))->assertUnauthorized();
});

describe('index', function () {
    test('lists only babies the user is linked to, with their role', function () {
        $user = User::factory()->create();
        $mine = babyFor($user, attributes: ['name' => 'Ada']);
        $shared = babyFor($user, Baby::ROLE_CAREGIVER, ['name' => 'Tobi']);
        babyFor(User::factory()->create(), attributes: ['name' => 'Someone else']);
        Sanctum::actingAs($user);

        $this->getJson(route('api.v1.babies.index'))
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $mine->id)
            ->assertJsonPath('data.0.role', 'owner')
            ->assertJsonPath('data.1.id', $shared->id)
            ->assertJsonPath('data.1.role', 'caregiver');
    });
});

describe('store', function () {
    test('creates a baby owned by the user', function () {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->postJson(route('api.v1.babies.store'), [
            'name' => 'Ada',
            'birth_date' => '2026-07-01',
            'timezone' => 'Africa/Lagos',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.name', 'Ada')
            ->assertJsonPath('data.birth_date', '2026-07-01')
            ->assertJsonPath('data.timezone', 'Africa/Lagos')
            ->assertJsonPath('data.role', 'owner');

        $baby = Baby::findOrFail($response->json('data.id'));
        expect($baby->users()->sole()->is($user))->toBeTrue();
    });

    test('returns 422 with rule codes for missing fields', function () {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson(route('api.v1.babies.store'), [])
            ->assertUnprocessable()
            ->assertExactJson([
                'code' => 'validation_failed',
                'errors' => [
                    'name' => ['required'],
                    'birth_date' => ['required'],
                    'timezone' => ['required'],
                ],
            ]);
    });

    test('returns 422 for an invalid birth date or timezone', function (array $input, string $field, string $code) {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson(route('api.v1.babies.store'), [
            'name' => 'Ada',
            'birth_date' => '2026-07-01',
            'timezone' => 'Europe/London',
            ...$input,
        ])
            ->assertUnprocessable()
            ->assertJsonPath("errors.$field", [$code]);
    })->with([
        'wrong date format' => [['birth_date' => '01/07/2026'], 'birth_date', 'date_format'],
        'far in the future' => [['birth_date' => now()->addYear()->toDateString()], 'birth_date', 'before_or_equal'],
        'too long ago' => [['birth_date' => now()->subYears(7)->toDateString()], 'birth_date', 'after_or_equal'],
        'unknown timezone' => [['timezone' => 'Mars/Olympus'], 'timezone', 'timezone'],
    ]);
});

describe('twins', function () {
    $newTwin = fn (string $twinOf) => ['name' => 'Ben', 'birth_date' => '2026-07-01', 'timezone' => 'Africa/Lagos', 'twin_of' => $twinOf];

    test('adding a twin links both babies in one group', function () use ($newTwin) {
        $user = User::factory()->create();
        $ada = babyFor($user);
        Sanctum::actingAs($user);

        $response = $this->postJson(route('api.v1.babies.store'), $newTwin($ada->id))->assertCreated();

        $group = $response->json('data.twin_group');
        expect($group)->not->toBeNull()
            ->and($ada->fresh()->twin_group)->toBe($group);
        $this->getJson(route('api.v1.babies.index'))->assertJsonPath('data.0.twin_group', $group)->assertJsonPath('data.1.twin_group', $group);
    });

    test('a third baby joins the existing group (triplets)', function () use ($newTwin) {
        $user = User::factory()->create();
        $ada = babyFor($user, attributes: ['twin_group' => $group = (string) Str::ulid()]);
        babyFor($user, attributes: ['twin_group' => $group]);
        Sanctum::actingAs($user);

        $this->postJson(route('api.v1.babies.store'), $newTwin($ada->id))->assertCreated()->assertJsonPath('data.twin_group', $group);
    });

    test('a baby without twin_of is single', function () {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson(route('api.v1.babies.store'), ['name' => 'Ada', 'birth_date' => '2026-07-01', 'timezone' => 'Africa/Lagos'])
            ->assertCreated()->assertJsonPath('data.twin_group', null);
    });

    test('cannot link to someone else’s baby', function () use ($newTwin) {
        $stranger = babyFor(User::factory()->create());
        Sanctum::actingAs(User::factory()->create());

        $this->postJson(route('api.v1.babies.store'), $newTwin($stranger->id))
            ->assertUnprocessable()->assertJsonPath('code', 'twin_not_found');
        expect(Baby::count())->toBe(1)->and($stranger->fresh()->twin_group)->toBeNull();
    });

    test('a viewer cannot link a twin to a baby they only view', function () use ($newTwin) {
        $user = User::factory()->create();
        $viewed = babyFor($user, Baby::ROLE_VIEWER);
        Sanctum::actingAs($user);

        $this->postJson(route('api.v1.babies.store'), $newTwin($viewed->id))->assertForbidden();
        expect(Baby::count())->toBe(1);
    });

    test('rejects a twin_of that is not an id', function () use ($newTwin) {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson(route('api.v1.babies.store'), $newTwin('not-an-id'))->assertUnprocessable()->assertJsonPath('code', 'validation_failed');
    });
});

describe('show', function () {
    test('returns the baby to a linked user', function () {
        $user = User::factory()->create();
        $baby = babyFor($user);
        Sanctum::actingAs($user);

        $this->getJson(route('api.v1.babies.show', $baby))
            ->assertOk()
            ->assertJsonPath('data.id', $baby->id);
    });

    test("returns 404 for another family's baby", function () {
        $baby = babyFor(User::factory()->create());
        Sanctum::actingAs(User::factory()->create());

        $this->getJson(route('api.v1.babies.show', $baby))
            ->assertNotFound()
            ->assertExactJson(['code' => 'not_found']);
    });
});

describe('update', function () {
    test('changes only the fields sent', function () {
        $user = User::factory()->create();
        $baby = babyFor($user, attributes: ['name' => 'Ada', 'timezone' => 'Europe/London']);
        Sanctum::actingAs($user);

        $this->patchJson(route('api.v1.babies.update', $baby), ['timezone' => 'America/New_York'])
            ->assertOk()
            ->assertJsonPath('data.name', 'Ada')
            ->assertJsonPath('data.timezone', 'America/New_York');

        expect($baby->fresh()->timezone)->toBe('America/New_York');
    });

    test("returns 404 and leaves another family's baby unchanged", function () {
        $baby = babyFor(User::factory()->create(), attributes: ['name' => 'Ada']);
        Sanctum::actingAs(User::factory()->create());

        $this->patchJson(route('api.v1.babies.update', $baby), ['name' => 'Changed'])->assertNotFound();

        expect($baby->fresh()->name)->toBe('Ada');
    });
});

describe('destroy', function () {
    test('soft deletes the baby for its owner', function () {
        $user = User::factory()->create();
        $baby = babyFor($user);
        Sanctum::actingAs($user);

        $this->deleteJson(route('api.v1.babies.destroy', $baby))->assertNoContent();

        $this->assertSoftDeleted($baby);
        $this->getJson(route('api.v1.babies.index'))->assertJsonCount(0, 'data');
    });

    test('returns 403 forbidden for a caregiver', function () {
        $user = User::factory()->create();
        $baby = babyFor($user, Baby::ROLE_CAREGIVER);
        Sanctum::actingAs($user);

        $this->deleteJson(route('api.v1.babies.destroy', $baby))
            ->assertForbidden()
            ->assertExactJson(['code' => 'forbidden']);

        $this->assertNotSoftDeleted($baby);
    });
});

describe('unlinking twins', function () {
    $twins = function (User $user, int $count = 2, string $role = Baby::ROLE_OWNER): array {
        $group = (string) Str::ulid();

        return array_map(fn () => babyFor($user, $role, ['twin_group' => $group]), range(1, $count));
    };

    test('unlinking one of two twins clears both', function () use ($twins) {
        $user = User::factory()->create();
        [$ada, $ben] = $twins($user);
        Sanctum::actingAs($user);

        $this->deleteJson(route('api.v1.babies.twin.destroy', $ada))->assertOk()->assertJsonPath('data.twin_group', null);

        expect($ada->fresh()->twin_group)->toBeNull()->and($ben->fresh()->twin_group)->toBeNull();
    });

    test('unlinking one triplet leaves the other two linked', function () use ($twins) {
        $user = User::factory()->create();
        [$ada, $ben, $cy] = $twins($user, 3);
        Sanctum::actingAs($user);

        $this->deleteJson(route('api.v1.babies.twin.destroy', $ada))->assertOk();

        expect($ada->fresh()->twin_group)->toBeNull()
            ->and($ben->fresh()->twin_group)->not->toBeNull()
            ->and($ben->fresh()->twin_group)->toBe($cy->fresh()->twin_group);
    });

    test('keeps the logs', function () use ($twins) {
        $user = User::factory()->create();
        [$ada] = $twins($user);
        BabyEvent::create(['id' => (string) Str::uuid(), 'baby_id' => $ada->id, 'type' => 'nappy', 'occurred_at' => now(), 'payload' => ['kind' => 'wet'], 'change_number' => 1, 'logged_by' => $user->id]);
        Sanctum::actingAs($user);

        $this->deleteJson(route('api.v1.babies.twin.destroy', $ada))->assertOk();

        expect(BabyEvent::where('baby_id', $ada->id)->count())->toBe(1);
    });

    test('a baby that is not a twin answers not_a_twin', function () {
        $user = User::factory()->create();
        $ada = babyFor($user);
        Sanctum::actingAs($user);

        $this->deleteJson(route('api.v1.babies.twin.destroy', $ada))->assertUnprocessable()->assertJsonPath('code', 'not_a_twin');
    });

    test('viewers cannot unlink', function () use ($twins) {
        $user = User::factory()->create();
        [$ada] = $twins($user, 2, Baby::ROLE_VIEWER);
        Sanctum::actingAs($user);

        $this->deleteJson(route('api.v1.babies.twin.destroy', $ada))->assertForbidden();
        expect($ada->fresh()->twin_group)->not->toBeNull();
    });

    test('strangers get a 404', function () use ($twins) {
        [$ada] = $twins(User::factory()->create());
        Sanctum::actingAs(User::factory()->create());

        $this->deleteJson(route('api.v1.babies.twin.destroy', $ada))->assertNotFound();
    });
});
