<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Api\ApiException;
use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\BabyInviteResource;
use App\Models\Baby;
use App\Models\BabyInvite;
use Illuminate\Database\Eloquent\Collection;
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

        // Includes invites made from a twin or sibling that also share this baby.
        return BabyInviteResource::collection($baby->sharedInvites()->open()->with('babies')->latest('baby_invites.created_at')->get());
    }

    /**
     * Make an invite. With an email, it's also sent there; inviting an email that already has an open
     * invite updates that invite's role and babies and sends it again rather than making a second one.
     * `baby_ids` adds more of the owner's babies (twins, siblings); the baby in the URL is always shared.
     */
    public function store(Request $request, Baby $baby): JsonResponse
    {
        Gate::authorize('manageMembers', $baby);

        $input = $request->validate([
            'role' => ['required', 'string', Rule::in(Baby::INVITABLE_ROLES)],
            'email' => ['sometimes', 'nullable', 'string', 'email:rfc', 'max:254'],
            'baby_ids' => ['sometimes', 'array', 'max:10'],
            'baby_ids.*' => ['string', 'ulid', 'distinct'],
        ]);
        $babies = $this->babiesToShare($request, $baby, $input['baby_ids'] ?? []);
        $email = isset($input['email']) ? Str::lower(trim($input['email'])) : null;

        if ($email !== null) {
            if ($email === Str::lower($request->user()->email)) {
                throw new ApiException('invite_self', Response::HTTP_UNPROCESSABLE_ENTITY);
            }
            // Only refused when accepting would change nothing: on every baby, with at least this role.
            if ($babies->every(fn (Baby $item) => in_array(
                $item->users()->whereRaw('lower(users.email) = ?', [$email])->value('baby_user.role'),
                $input['role'] === Baby::ROLE_CAREGIVER ? [Baby::ROLE_OWNER, Baby::ROLE_CAREGIVER] : [Baby::ROLE_OWNER, ...Baby::INVITABLE_ROLES],
                true,
            ))) {
                throw new ApiException('already_member', Response::HTTP_CONFLICT);
            }
        }

        [$invite, $created] = DB::transaction(function () use ($baby, $babies, $request, $input, $email): array {
            // Lock the baby so two quick taps can't both slip under the limit.
            Baby::query()->whereKey($baby->id)->lockForUpdate()->firstOrFail();

            $existing = $email === null ? null : $baby->sharedInvites()->open()->where('email', $email)->first();
            if ($existing !== null) {
                $existing->forceFill(['role' => $input['role']])->save();
                $existing->shareBabies($babies);

                return [$existing, false];
            }

            if ($baby->sharedInvites()->open()->count() >= BabyInvite::MAX_OPEN) {
                throw new ApiException('invite_limit_reached', Response::HTTP_CONFLICT, ['max' => BabyInvite::MAX_OPEN]);
            }

            return [BabyInvite::issue($baby, $request->user(), $input['role'], $email, $babies), true];
        });
        $invite->load('babies');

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

        $model = $baby->sharedInvites()->open()->whereKey($invite)->with('babies')->firstOrFail();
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

        $model = $baby->sharedInvites()->whereKey($invite)->whereNull('accepted_at')->firstOrFail();
        $model->revoked_at ??= now();
        $model->save();

        return response()->noContent();
    }

    /**
     * The URL baby plus the requested ones. Each must be a baby this user can see (else baby_not_found,
     * so ids can't be probed) and owns (else 403), since only owners share a baby.
     *
     * @param  list<string>  $ids
     * @return Collection<int, Baby>
     */
    private function babiesToShare(Request $request, Baby $baby, array $ids): Collection
    {
        $ids = array_values(array_diff($ids, [$baby->id]));
        $others = $request->user()->babies()->whereKey($ids)->get();
        if ($others->count() !== count($ids)) {
            throw new ApiException('baby_not_found', Response::HTTP_UNPROCESSABLE_ENTITY);
        }
        $others->each(fn (Baby $other) => Gate::authorize('manageMembers', $other));

        return (new Collection([$baby]))->merge($others);
    }
}
