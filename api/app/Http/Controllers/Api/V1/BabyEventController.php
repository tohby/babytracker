<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Api\ApiException;
use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\BabyEventResource;
use App\Models\Baby;
use App\Models\BabyEvent;
use App\Rules\EventPayload;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class BabyEventController extends Controller
{
    public function index(Request $request, Baby $baby): JsonResponse
    {
        Gate::authorize('view', $baby);

        $input = $request->validate([
            'after' => ['sometimes', 'integer', 'min:0'],
            'limit' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);
        $after = (int) ($input['after'] ?? 0);
        $limit = (int) ($input['limit'] ?? 100);
        $events = BabyEvent::query()->with('author')->where('baby_id', $baby->id)
            ->where('change_number', '>', $after)
            ->orderBy('change_number')->limit($limit + 1)->get();
        $hasMore = $events->count() > $limit;
        $page = $events->take($limit);

        return response()->json([
            'data' => BabyEventResource::collection($page)->resolve(),
            'next_cursor' => $page->last()?->change_number ?? $after,
            'has_more' => $hasMore,
        ]);
    }

    public function upsert(Request $request, Baby $baby, string $id): JsonResponse
    {
        Gate::authorize('log', $baby);

        $input = $request->validate([
            'mutation_id' => ['required', 'uuid'],
            'type' => ['required', 'string', Rule::in(['feed', 'sleep', 'nappy', 'nursing', 'pumping', 'solids', 'medicine', 'growth', 'bath', 'tummy', 'activity'])],
            'occurred_at' => ['required', 'date'],
            'ended_at' => ['present', 'nullable', 'date', 'after_or_equal:occurred_at'],
            'payload' => ['present', 'array', new EventPayload],
            'note' => ['present', 'nullable', 'string', 'max:10000'],
            'deleted' => ['required', 'boolean'],
        ]);

        $snapshot = DB::transaction(function () use ($baby, $id, $input, $request): array {
            $lockedBaby = Baby::query()->whereKey($baby->id)->lockForUpdate()->firstOrFail();

            $receipt = DB::table('baby_event_mutations')
                ->where('baby_id', $baby->id)->where('mutation_id', $input['mutation_id'])->first();
            if ($receipt !== null) {
                if ($receipt->event_id !== $id) {
                    throw new ApiException('mutation_id_conflict', 409);
                }

                return json_decode($receipt->response, true, flags: JSON_THROW_ON_ERROR);
            }

            $event = BabyEvent::query()->whereKey($id)->first();
            if ($event !== null && $event->baby_id !== $baby->id) {
                throw new ApiException('event_id_conflict', 409);
            }

            if ($event !== null && $this->reopensStoppedTimer($event, $input)) {
                // Stop wins: a pause or side switch sent late (say from an offline phone) must not
                // restart a timer another phone already stopped. Answer with the finished entry.
                $event->load('author');
                $snapshot = (new BabyEventResource($event))->resolve();
            } else {
                $snapshot = $this->write($lockedBaby, $event, $id, $input, $request->user()->id);
            }

            DB::table('baby_event_mutations')->insert([
                'baby_id' => $baby->id,
                'mutation_id' => $input['mutation_id'],
                'event_id' => $id,
                'response' => json_encode($snapshot, JSON_THROW_ON_ERROR),
                'created_at' => now(),
            ]);

            return $snapshot;
        });

        return response()->json(['data' => $snapshot]);
    }

    /**
     * A running timer is an event with a `timer` payload and no end. Once it has an end, a running-timer
     * write for it is stale.
     *
     * @param  array<string, mixed>  $input
     */
    private function reopensStoppedTimer(BabyEvent $event, array $input): bool
    {
        return $event->ended_at !== null && $event->deleted_at === null
            && $input['ended_at'] === null && ! $input['deleted'] && array_key_exists('timer', $input['payload']);
    }

    /**
     * @param  array<string, mixed>  $input
     * @return array<string, mixed>
     */
    private function write(Baby $lockedBaby, ?BabyEvent $event, string $id, array $input, int $userId): array
    {
        $nextNumber = $lockedBaby->event_change_number + 1;
        $lockedBaby->event_change_number = $nextNumber;
        $lockedBaby->save();

        $event ??= new BabyEvent(['id' => $id, 'baby_id' => $lockedBaby->id, 'logged_by' => $userId]);
        $event->fill([
            'type' => $input['type'],
            'occurred_at' => Carbon::parse($input['occurred_at'])->utc(),
            'ended_at' => $input['ended_at'] === null ? null : Carbon::parse($input['ended_at'])->utc(),
            'payload' => (object) $input['payload'],
            'note' => $input['note'],
            'deleted_at' => $input['deleted'] ? now() : null,
            'change_number' => $nextNumber,
        ]);
        $event->save();
        $event->load('author');

        return (new BabyEventResource($event))->resolve();
    }
}
