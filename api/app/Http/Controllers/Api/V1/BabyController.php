<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Api\ApiException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\StoreBabyRequest;
use App\Http\Requests\Api\V1\UpdateBabyRequest;
use App\Http\Resources\Api\V1\BabyResource;
use App\Models\Baby;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;

class BabyController extends Controller
{
    /**
     * Babies the signed-in user can see, oldest link first.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $babies = $request->user()->babies()->orderBy('baby_user.created_at')->get();

        return BabyResource::collection($babies);
    }

    /**
     * Add a baby; the creator becomes its owner.
     */
    public function store(StoreBabyRequest $request): JsonResponse
    {
        $twin = null;
        if ($request->filled('twin_of')) {
            $twin = $request->user()->babies()->whereKey($request->string('twin_of'))->first();
            if ($twin === null) {
                throw new ApiException('twin_not_found', Response::HTTP_UNPROCESSABLE_ENTITY);
            }
            Gate::authorize('update', $twin);
        }

        $shareFrom = null;
        if ($request->filled('share_from')) {
            $shareFrom = $request->user()->babies()->whereKey($request->string('share_from'))->first();
            if ($shareFrom === null) {
                throw new ApiException('baby_not_found', Response::HTTP_UNPROCESSABLE_ENTITY);
            }
            Gate::authorize('manageMembers', $shareFrom);
        }

        $baby = DB::transaction(function () use ($request, $twin, $shareFrom) {
            $baby = new Baby($request->safe()->except(['twin_of', 'share_from']));
            if ($twin !== null) {
                // Join the twin's group, or start one with them.
                $group = $twin->twin_group ?? (string) Str::ulid();
                $twin->forceFill(['twin_group' => $group])->save();
                $baby->twin_group = $group;
            }
            $baby->save();
            $baby->users()->attach($request->user(), ['role' => Baby::ROLE_OWNER]);
            $shareFrom?->users()->wherePivotIn('role', Baby::INVITABLE_ROLES)->get()
                ->each(fn ($member) => $baby->users()->attach($member, ['role' => $member->pivot->role]));

            return $baby;
        });

        $baby = $request->user()->babies()->whereKey($baby->id)->firstOrFail();

        return (new BabyResource($baby))->response()->setStatusCode(Response::HTTP_CREATED);
    }

    public function show(Request $request, Baby $baby): BabyResource
    {
        Gate::authorize('view', $baby);

        return new BabyResource($request->user()->babies()->whereKey($baby->id)->firstOrFail());
    }

    public function update(UpdateBabyRequest $request, Baby $baby): BabyResource
    {
        Gate::authorize('update', $baby);

        $baby->update($request->validated());

        return new BabyResource($request->user()->babies()->whereKey($baby->id)->firstOrFail());
    }

    /**
     * Soft delete, so a mistaken tap can be undone later.
     */
    public function destroy(Baby $baby): Response
    {
        Gate::authorize('delete', $baby);

        $baby->delete();

        return response()->noContent();
    }
}
