<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Api\ApiException;
use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\BabyInviteResource;
use App\Models\Baby;
use App\Models\BabyInvite;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * The owner's side of invites: make one to share, see the open ones, cancel one.
 */
class BabyInviteController extends Controller
{
    /**
     * Open (unused, unexpired, not cancelled) invites, newest first.
     */
    public function index(Baby $baby): AnonymousResourceCollection
    {
        Gate::authorize('manageMembers', $baby);

        return BabyInviteResource::collection($baby->invites()->open()->latest()->get());
    }

    /**
     * Make an invite. With an email, it's also sent there; inviting an email that already has an open
     * invite updates that invite's role and sends it again rather than making a second one.
     */
    public function store(Request $request, Baby $baby): JsonResponse
    {
        Gate::authorize('manageMembers', $baby);

        $input = $request->validate([
            'role' => ['required', 'string', Rule::in(Baby::INVITABLE_ROLES)],
            'email' => ['sometimes', 'nullable', 'string', 'email:rfc', 'max:254'],
        ]);
        $email = isset($input['email']) ? Str::lower(trim($input['email'])) : null;

        if ($email !== null) {
            if ($email === Str::lower($request->user()->email)) {
                throw new ApiException('invite_self', Response::HTTP_UNPROCESSABLE_ENTITY);
            }
            if ($baby->users()->whereRaw('lower(users.email) = ?', [$email])->exists()) {
                throw new ApiException('already_member', Response::HTTP_CONFLICT);
            }
        }

        [$invite, $created] = DB::transaction(function () use ($baby, $request, $input, $email): array {
            // Lock the baby so two quick taps can't both slip under the limit.
            Baby::query()->whereKey($baby->id)->lockForUpdate()->firstOrFail();

            $existing = $email === null ? null : $baby->invites()->open()->where('email', $email)->first();
            if ($existing !== null) {
                $existing->forceFill(['role' => $input['role']])->save();

                return [$existing, false];
            }

            if ($baby->invites()->open()->count() >= BabyInvite::MAX_OPEN) {
                throw new ApiException('invite_limit_reached', Response::HTTP_CONFLICT, ['max' => BabyInvite::MAX_OPEN]);
            }

            return [BabyInvite::issue($baby, $request->user(), $input['role'], $email), true];
        });

        $invite->send();

        return (new BabyInviteResource($invite))->response()
            ->setStatusCode($created ? Response::HTTP_CREATED : Response::HTTP_OK);
    }

    /**
     * Email an invite again, with a fresh 7 days. Link-only invites have nothing to send.
     */
    public function resend(Baby $baby, string $invite): BabyInviteResource
    {
        Gate::authorize('manageMembers', $baby);

        $model = $baby->invites()->open()->whereKey($invite)->firstOrFail();
        if ($model->email === null) {
            throw new ApiException('invite_has_no_email', Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $model->send();

        return new BabyInviteResource($model);
    }

    /**
     * Cancel an invite. The link and code stop working straight away.
     */
    public function destroy(Baby $baby, string $invite): Response
    {
        Gate::authorize('manageMembers', $baby);

        $model = $baby->invites()->whereKey($invite)->whereNull('accepted_at')->firstOrFail();
        $model->revoked_at ??= now();
        $model->save();

        return response()->noContent();
    }
}
