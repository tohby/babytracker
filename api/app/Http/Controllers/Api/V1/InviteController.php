<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Api\ApiException;
use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\BabyResource;
use App\Models\Baby;
use App\Models\BabyInvite;
use App\Models\OnboardingProgress;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

/**
 * The invitee's side: look at an invite before joining, then accept it.
 * Both need a signed-in account; the app signs people up first and keeps the code.
 * Accepting also finishes onboarding, so someone joining a partner's baby doesn't have to add one.
 */
class InviteController extends Controller
{
    /**
     * Who is inviting you to which babies, and with what role. `baby` is the main one (older apps read it).
     */
    public function show(Request $request, string $code): JsonResponse
    {
        $invite = $this->usableInvite($code);
        $invite->load(['baby', 'babies', 'inviter']);
        $babies = $this->babiesOf($invite);
        $joined = $babies->reject(fn (Baby $baby) => $this->gains($baby, $request->user()->id, $invite->role))->count();

        return response()->json(['data' => [
            'baby' => [
                'id' => $invite->baby->id,
                'name' => $invite->baby->name,
                'birth_date' => $invite->baby->birth_date->toDateString(),
            ],
            'babies' => $babies->map(fn ($baby) => [
                'id' => $baby->id,
                'name' => $baby->name,
                'birth_date' => $baby->birth_date->toDateString(),
            ])->values(),
            'invited_by' => $invite->inviter ? ['name' => $invite->inviter->name] : null,
            'role' => $invite->role,
            'expires_at' => $invite->expires_at->toIso8601String(),
            // True only when accepting would change nothing (on every baby, with at least this role).
            'already_member' => $joined === $babies->count(),
        ]]);
    }

    /**
     * Join every baby the invite shares with its role. Single use: the invite is spent once accepted.
     * Answers with the main baby (or the first one joined) as `data`, and every baby joined as `babies`.
     */
    public function accept(Request $request, string $code): JsonResponse
    {
        $user = $request->user();
        $found = $this->usableInvite($code);

        $joinedIds = DB::transaction(function () use ($found, $user): array {
            $invite = BabyInvite::query()->whereKey($found->id)->lockForUpdate()->firstOrFail();
            if ($reason = $invite->unusableReason()) {
                throw $this->failure($reason);
            }

            $babies = $this->babiesOf($invite);
            if ($babies->isEmpty()) {
                throw $this->failure('invite_not_found');
            }
            Baby::query()->whereKey($babies->modelKeys())->lockForUpdate()->get();

            // Join the babies they're not on, and lift viewer to caregiver where the invite gives more (never lower).
            $changes = $babies->filter(fn (Baby $baby) => $this->gains($baby, $user->id, $invite->role));
            // Already on every baby (including the owner tapping their own link): keep the invite for someone else.
            if ($changes->isEmpty()) {
                throw new ApiException('already_member', Response::HTTP_CONFLICT, ['baby_id' => $babies->first()->id]);
            }

            $changes->each(function (Baby $baby) use ($user, $invite) {
                if ($baby->users()->whereKey($user->id)->exists()) {
                    $baby->users()->updateExistingPivot($user->id, ['role' => $invite->role]);
                } else {
                    $baby->users()->attach($user, ['role' => $invite->role]);
                }
            });
            $missing = $changes;
            $invite->forceFill(['accepted_by' => $user->id, 'accepted_at' => now()])->save();

            // Joining someone's baby replaces the "add your baby" onboarding.
            $progress = OnboardingProgress::firstOrNew(['user_id' => $user->id]);
            if ($progress->completed_at === null) {
                $steps = config('nappa.onboarding_steps');
                $progress->forceFill(['last_step' => end($steps), 'completed_at' => now()])->save();
            }

            return $missing->modelKeys();
        });

        $joined = $user->babies()->whereKey($joinedIds)->get()->sortBy(fn (Baby $baby) => array_search($baby->id, $joinedIds, true))->values();

        return (new BabyResource($joined->first()))
            ->additional(['babies' => BabyResource::collection($joined)])
            ->response()->setStatusCode(Response::HTTP_OK);
    }

    private function usableInvite(string $code): BabyInvite
    {
        $invite = BabyInvite::findByCode($code);
        if ($invite === null || $this->babiesOf($invite)->isEmpty()) {
            throw $this->failure('invite_not_found');
        }
        if ($reason = $invite->unusableReason()) {
            throw $this->failure($reason);
        }

        return $invite;
    }

    private function failure(string $reason): ApiException
    {
        return new ApiException($reason, $reason === 'invite_not_found' ? Response::HTTP_NOT_FOUND : Response::HTTP_GONE);
    }

    /**
     * The babies an invite shares that still exist, main baby first.
     *
     * @return Collection<int, Baby>
     */
    private function babiesOf(BabyInvite $invite): Collection
    {
        $babies = $invite->babies()->get();

        return $babies->isEmpty() && $invite->baby !== null ? new Collection([$invite->baby]) : $babies;
    }

    /**
     * Whether accepting would give this user something on the baby: joining it, or going from viewer to caregiver.
     */
    private function gains(Baby $baby, int $userId, string $role): bool
    {
        $current = $baby->users()->whereKey($userId)->value('baby_user.role');

        return $current === null || ($current === Baby::ROLE_VIEWER && $role === Baby::ROLE_CAREGIVER);
    }
}
