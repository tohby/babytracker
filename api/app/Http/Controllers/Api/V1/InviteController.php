<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Api\ApiException;
use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\BabyResource;
use App\Models\BabyInvite;
use App\Models\OnboardingProgress;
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
     * Who is inviting you to which baby, and with what role.
     */
    public function show(Request $request, string $code): JsonResponse
    {
        $invite = $this->usableInvite($code);
        $invite->load(['baby', 'inviter']);

        return response()->json(['data' => [
            'baby' => [
                'id' => $invite->baby->id,
                'name' => $invite->baby->name,
                'birth_date' => $invite->baby->birth_date->toDateString(),
            ],
            'invited_by' => $invite->inviter ? ['name' => $invite->inviter->name] : null,
            'role' => $invite->role,
            'expires_at' => $invite->expires_at->toIso8601String(),
            'already_member' => $invite->baby->users()->whereKey($request->user()->id)->exists(),
        ]]);
    }

    /**
     * Join the baby with the invite's role. Single use: the invite is spent once accepted.
     */
    public function accept(Request $request, string $code): JsonResponse
    {
        $user = $request->user();
        $found = $this->usableInvite($code);

        $babyId = DB::transaction(function () use ($found, $user): string {
            $invite = BabyInvite::query()->whereKey($found->id)->lockForUpdate()->firstOrFail();
            if ($reason = $invite->unusableReason()) {
                throw $this->failure($reason);
            }

            $baby = $invite->baby()->lockForUpdate()->first();
            if ($baby === null) {
                throw $this->failure('invite_not_found');
            }

            // Already on this baby (including the owner tapping their own link): keep the invite for someone else.
            if ($baby->users()->whereKey($user->id)->exists()) {
                throw new ApiException('already_member', Response::HTTP_CONFLICT, ['baby_id' => $baby->id]);
            }

            $baby->users()->attach($user, ['role' => $invite->role]);
            $invite->forceFill(['accepted_by' => $user->id, 'accepted_at' => now()])->save();

            // Joining someone's baby replaces the "add your baby" onboarding.
            $progress = OnboardingProgress::firstOrNew(['user_id' => $user->id]);
            if ($progress->completed_at === null) {
                $steps = config('nappa.onboarding_steps');
                $progress->forceFill(['last_step' => end($steps), 'completed_at' => now()])->save();
            }

            return $baby->id;
        });

        $baby = $user->babies()->whereKey($babyId)->firstOrFail();

        return (new BabyResource($baby))->response()->setStatusCode(Response::HTTP_OK);
    }

    private function usableInvite(string $code): BabyInvite
    {
        $invite = BabyInvite::findByCode($code);
        if ($invite === null || $invite->baby === null) {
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
}
