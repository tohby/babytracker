<?php

namespace App\Http\Resources\Api\V1;

use App\Models\BabyInvite;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * An invite as its owner sees it: includes the code and link so it can be shared again.
 *
 * @mixin BabyInvite
 */
class BabyInviteResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'baby_id' => $this->baby_id,
            // Every baby the invite shares, main baby first (twins and siblings share one invite).
            'babies' => $this->whenLoaded('babies', fn () => $this->babies->map(fn ($baby) => ['id' => $baby->id, 'name' => $baby->name])->values()),
            'role' => $this->role,
            'email' => $this->email,
            'code' => $this->code,
            'url' => $this->url(),
            'expires_at' => $this->expires_at->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
