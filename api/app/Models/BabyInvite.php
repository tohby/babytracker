<?php

namespace App\Models;

use App\Notifications\CaregiverInvite;
use App\Support\Locales;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Prunable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;

/**
 * A single-use invite to join one or more babies' logs (twins, siblings). Shared as a link or typed as a code.
 *
 * @property string $id
 * @property string $baby_id
 * @property int|null $invited_by
 * @property string $role
 * @property string|null $email
 * @property string $code_hash
 * @property string $code
 * @property CarbonInterface $expires_at
 * @property int|null $accepted_by
 * @property CarbonInterface|null $accepted_at
 * @property CarbonInterface|null $revoked_at
 * @property CarbonInterface|null $created_at
 * @property CarbonInterface|null $updated_at
 */
class BabyInvite extends Model
{
    use HasUlids, Prunable;

    public const TTL_DAYS = 7;

    /** Open invites per baby, so a lost phone can't mint thousands of live codes. */
    public const MAX_OPEN = 10;

    public const CODE_LENGTH = 10;

    /** No 0/O, 1/I/L or U: easy to read aloud and type. 30 symbols × 10 ≈ 49 bits. */
    private const ALPHABET = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';

    /** @var list<string> */
    protected $hidden = ['code_hash', 'code'];

    protected function casts(): array
    {
        return [
            'code' => 'encrypted',
            'expires_at' => 'datetime',
            'accepted_at' => 'datetime',
            'revoked_at' => 'datetime',
        ];
    }

    /**
     * Make an invite and return it with its plain code set.
     */
    /**
     * @param  iterable<Baby>  $also  other babies the invite shares besides $baby (twins, siblings)
     */
    public static function issue(Baby $baby, User $inviter, string $role, ?string $email = null, iterable $also = []): self
    {
        $code = self::generateCode();

        $invite = new self;
        $invite->forceFill([
            'baby_id' => $baby->id,
            'invited_by' => $inviter->id,
            'role' => $role,
            'email' => $email === null ? null : Str::lower(trim($email)),
            'code_hash' => self::hashCode($code),
            'code' => $code,
            'expires_at' => now()->addDays(self::TTL_DAYS),
        ])->save();
        $invite->shareBabies($also);

        return $invite;
    }

    public static function generateCode(): string
    {
        $max = strlen(self::ALPHABET) - 1;

        return implode('', array_map(fn () => self::ALPHABET[random_int(0, $max)], range(1, self::CODE_LENGTH)));
    }

    /**
     * Uppercase and strip spaces/dashes, so "abcde-fghjk" from a link or keyboard matches.
     */
    public static function normalizeCode(string $code): string
    {
        return Str::upper((string) preg_replace('/[^A-Za-z0-9]/', '', $code));
    }

    public static function hashCode(string $code): string
    {
        return hash('sha256', self::normalizeCode($code));
    }

    public static function findByCode(string $code): ?self
    {
        $normalized = self::normalizeCode($code);
        if (strlen($normalized) !== self::CODE_LENGTH) {
            return null;
        }

        return self::query()->where('code_hash', self::hashCode($normalized))->first();
    }

    /**
     * Why this invite can't be used, as an API error code, or null if it can.
     */
    public function unusableReason(): ?string
    {
        return match (true) {
            $this->revoked_at !== null => 'invite_not_found',
            $this->accepted_at !== null => 'invite_used',
            $this->expires_at->isPast() => 'invite_expired',
            default => null,
        };
    }

    /**
     * @param  Builder<self>  $query
     */
    public function scopeOpen(Builder $query): void
    {
        $query->whereNull('accepted_at')->whereNull('revoked_at')->where('expires_at', '>', now());
    }

    /**
     * Email the invite (again). Each send gives it a fresh 7 days.
     */
    public function send(): void
    {
        if ($this->email === null) {
            return;
        }

        $this->forceFill(['expires_at' => now()->addDays(self::TTL_DAYS)])->save();
        $this->loadMissing(['baby', 'babies', 'inviter']);

        // The invitee's language if they already use Nappa; otherwise the inviter's, who likely shares it.
        $locale = User::query()->where('email', $this->email)->first()?->preferredLocale()
            ?? $this->inviter?->preferredLocale()
            ?? Locales::fallback();

        Notification::route('mail', $this->email)->notify((new CaregiverInvite($this))->locale($locale));
    }

    /**
     * Link to share. Opens the app (or the invite page) with the code filled in.
     */
    public function url(): string
    {
        return rtrim((string) config('nappa.invites.url'), '/').'/'.$this->code;
    }

    /**
     * Set which babies the invite shares: always its main baby, plus $also.
     *
     * @param  iterable<Baby>  $also
     */
    public function shareBabies(iterable $also = []): void
    {
        $ids = collect($also)->map(fn (Baby $baby) => $baby->id)->push($this->baby_id)->unique()->values()->all();
        $this->babies()->sync($ids);
    }

    /**
     * Every baby the invite shares, main baby first.
     *
     * @return BelongsToMany<Baby, $this>
     */
    public function babies(): BelongsToMany
    {
        return $this->belongsToMany(Baby::class, 'baby_invite_baby')
            ->orderByRaw('case when babies.id = ? then 0 else 1 end', [$this->baby_id])
            ->orderBy('babies.created_at');
    }

    /**
     * Baby names for the email, as one phrase: "Tobi", "Tobi and Kemi", "Tobi, Kemi and Ayo".
     */
    public function babyNames(): string
    {
        $names = $this->babies->pluck('name')->all() ?: [$this->baby->name];
        if (count($names) === 1) {
            return $names[0];
        }
        $last = array_pop($names);

        return __('notifications.names_and', ['rest' => implode(__('notifications.names_separator'), $names), 'last' => $last]);
    }

    /** @return BelongsTo<Baby, $this> */
    public function baby(): BelongsTo
    {
        return $this->belongsTo(Baby::class);
    }

    /** @return BelongsTo<User, $this> */
    public function inviter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'invited_by');
    }

    /**
     * Keep used, revoked and expired invites for 30 days (so "used"/"expired" answers stay accurate), then drop them.
     *
     * @return Builder<self>
     */
    public function prunable(): Builder
    {
        $cutoff = now()->subDays(30);

        return self::query()->where(fn (Builder $q) => $q
            ->where('expires_at', '<', $cutoff)
            ->orWhere('accepted_at', '<', $cutoff)
            ->orWhere('revoked_at', '<', $cutoff));
    }
}
