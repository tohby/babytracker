<?php

namespace App\Http\Resources\Api\V1;

use App\Models\User;
use Illuminate\Database\Eloquent\Relations\Pivot;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Someone linked to a baby, loaded through baby->users() so the pivot carries the role.
 *
 * @mixin User
 *
 * @property-read Pivot $pivot
 */
class BabyMemberResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'avatar_url' => $this->avatarUrl(),
            'role' => $this->pivot->getAttribute('role'),
            'joined_at' => $this->pivot->getAttribute('created_at')?->toIso8601String(),
            'baby_ids' => $this->getAttribute('family_baby_ids') ?? [],
        ];
    }
}
