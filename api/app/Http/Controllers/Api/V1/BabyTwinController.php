<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Api\ApiException;
use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\BabyResource;
use App\Models\Baby;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class BabyTwinController extends Controller
{
    /**
     * Take a baby out of its twin group. Logs are untouched; the babies just stop being shown and
     * logged together. A group left with one baby is cleared too, so it never links a baby to itself.
     */
    public function destroy(Request $request, Baby $baby): BabyResource
    {
        Gate::authorize('update', $baby);

        $group = $baby->twin_group;
        if ($group === null) {
            throw new ApiException('not_a_twin', Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        DB::transaction(function () use ($baby, $group) {
            $baby->forceFill(['twin_group' => null])->save();

            $left = Baby::query()->where('twin_group', $group)->get();
            if ($left->count() === 1) {
                $left->first()->forceFill(['twin_group' => null])->save();
            }
        });

        return new BabyResource($request->user()->babies()->whereKey($baby->id)->firstOrFail());
    }
}
