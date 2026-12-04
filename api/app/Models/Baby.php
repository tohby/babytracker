<?php

namespace App\Models;

use Database\Factories\BabyFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $name
 * @property Carbon $birth_date
 * @property string $timezone
 * @property string|null $feeding_method
 * @property string|null $usual_wake_time
 * @property string|null $twin_group
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property Carbon|null $deleted_at
 */
#[Fillable(['name', 'birth_date', 'timezone', 'feeding_method', 'usual_wake_time'])]
class Baby extends Model
{
    /** @use HasFactory<BabyFactory> */
    use HasFactory, HasUlids, SoftDeletes;

    public const ROLE_OWNER = 'owner';

    public const ROLE_CAREGIVER = 'caregiver';

    /** Sees the logs but can't add, edit or delete anything. */
    public const ROLE_VIEWER = 'viewer';

    /** Roles an invite can grant. There is one owner, the person who added the baby. */
    public const INVITABLE_ROLES = [self::ROLE_CAREGIVER, self::ROLE_VIEWER];

    public const FEEDING_METHODS = ['breast_milk', 'formula', 'combination', 'solids'];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'birth_date' => 'date',
        ];
    }

    /**
     * Everyone who can see and log for this baby.
     *
     * @return BelongsToMany<User, $this>
     */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class)->withPivot('role')->withTimestamps();
    }

    /**
     * @return HasMany<BabyInvite, $this>
     */
    public function invites(): HasMany
    {
        return $this->hasMany(BabyInvite::class);
    }

    /**
     * Invites that share this baby, including ones made from a twin or sibling.
     *
     * @return BelongsToMany<BabyInvite, $this>
     */
    public function sharedInvites(): BelongsToMany
    {
        return $this->belongsToMany(BabyInvite::class, 'baby_invite_baby');
    }

    /**
     * The owner's babies: the "family" an invite, a removal or leaving can cover.
     *
     * @return Collection<int, Baby>
     */
    public function family(): Collection
    {
        $ownerId = $this->users()->wherePivot('role', self::ROLE_OWNER)->value('users.id');
        if ($ownerId === null) {
            return new Collection([$this]);
        }

        return self::query()
            ->whereHas('users', fn ($q) => $q->whereKey($ownerId)->where('baby_user.role', self::ROLE_OWNER))
            ->orderBy('created_at')
            ->get();
    }
}
