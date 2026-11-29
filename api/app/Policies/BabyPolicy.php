<?php

namespace App\Policies;

use App\Models\Baby;
use App\Models\User;
use Illuminate\Auth\Access\Response;

/**
 * Roles: owner (added the baby; everything), caregiver (logs and edits), viewer (read only).
 * Non-members always get a 404, so baby ids can't be probed.
 */
class BabyPolicy
{
    /**
     * Anyone linked to the baby can see it and its logs.
     */
    public function view(User $user, Baby $baby): Response
    {
        return $this->isMember($user, $baby) ? Response::allow() : Response::denyAsNotFound();
    }

    /**
     * Owners and caregivers can edit the baby's profile.
     */
    public function update(User $user, Baby $baby): Response
    {
        return $this->allowRoles($user, $baby, [Baby::ROLE_OWNER, Baby::ROLE_CAREGIVER]);
    }

    /**
     * Owners and caregivers can add, edit and delete log entries. Viewers can't.
     */
    public function log(User $user, Baby $baby): Response
    {
        return $this->allowRoles($user, $baby, [Baby::ROLE_OWNER, Baby::ROLE_CAREGIVER]);
    }

    /**
     * Only the owner invites people and removes them.
     */
    public function manageMembers(User $user, Baby $baby): Response
    {
        return $this->allowRoles($user, $baby, [Baby::ROLE_OWNER]);
    }

    /**
     * Only the owner can delete a baby.
     */
    public function delete(User $user, Baby $baby): Response
    {
        return $this->allowRoles($user, $baby, [Baby::ROLE_OWNER]);
    }

    /**
     * @param  list<string>  $roles
     */
    private function allowRoles(User $user, Baby $baby, array $roles): Response
    {
        $role = $this->role($user, $baby);
        if ($role === null) {
            return Response::denyAsNotFound();
        }

        return in_array($role, $roles, true) ? Response::allow() : Response::deny();
    }

    private function isMember(User $user, Baby $baby): bool
    {
        return $this->role($user, $baby) !== null;
    }

    private function role(User $user, Baby $baby): ?string
    {
        /** @var string|null */
        return $baby->users()->whereKey($user->id)->value('baby_user.role');
    }
}
