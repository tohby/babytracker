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

        return BabyMemberResource::collection($members);
    }

    /**
     * Remove someone (owner only), or leave yourself. The owner can't leave; they delete the baby instead.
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

        $baby->users()->detach($user);

        return response()->noContent();
    }
}
