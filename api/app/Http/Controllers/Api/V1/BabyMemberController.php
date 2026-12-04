<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Api\ApiException;
use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\BabyMemberResource;
use App\Models\Baby;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

/**
 * Who is on a baby's logs. The owner can remove people; anyone else can leave.
 */
class BabyMemberController extends Controller
{
    /**
     * Everyone linked to the baby, owner first, then by when they joined.
     */
    public function index(Baby $baby): AnonymousResourceCollection
    {
        Gate::authorize('view', $baby);

        $members = $baby->users()
            ->orderByRaw('case when baby_user.role = ? then 0 else 1 end', [Baby::ROLE_OWNER])
            ->orderBy('baby_user.created_at')
            ->get();

        // Which of the family's babies (that the caller can see) each person is on, so removing someone
        // from the whole family can say which babies they lose.
        $visible = request()->user()->babies()->whereKey($baby->family()->modelKeys())->pluck('babies.id');
        $links = DB::table('baby_user')->whereIn('baby_id', $visible)->whereIn('user_id', $members->modelKeys())->get(['baby_id', 'user_id'])->groupBy('user_id');
        $members->each(fn (User $member) => $member->setAttribute('family_baby_ids', $links->get($member->id)?->pluck('baby_id')->values()->all() ?? [$baby->id]));

        return BabyMemberResource::collection($members);
    }

    /**
     * Remove someone (owner only), or leave yourself. The owner can't leave; they delete the baby instead.
     * With `family=1` it covers every baby of this baby's owner that the person is on (twins, siblings).
     */
    public function destroy(Request $request, Baby $baby, User $user): Response
    {
        Gate::authorize('view', $baby);

        $role = $baby->users()->whereKey($user->id)->value('baby_user.role');
        if ($role === null) {
            abort(Response::HTTP_NOT_FOUND);
        }

        if ($role === Baby::ROLE_OWNER) {
            throw new ApiException('owner_cannot_leave', Response::HTTP_CONFLICT);
        }

        if (! $request->user()->is($user)) {
            Gate::authorize('manageMembers', $baby);
        }

        $babies = $request->boolean('family')
            ? $baby->family()->filter(fn (Baby $item) => in_array($item->users()->whereKey($user->id)->value('baby_user.role'), Baby::INVITABLE_ROLES, true))
            : collect([$baby]);
        $babies->each(fn (Baby $item) => $item->users()->detach($user));

        return response()->noContent();
    }
}
