import { inviteCodeFromPath, pendingInvite } from '@/lib/family';

/**
 * Runs on every incoming link, outside React (no session here). Invite links are parked in
 * `pendingInvite`; the root layout opens them once the user is signed in, so a link tapped
 * before signing up still works afterwards. Must never throw.
 */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  try {
    const code = inviteCodeFromPath(path);
    if (!code) return path;
    pendingInvite.set(code);
    // Cold start lands on "/" (which routes by session); a warm open stays where it is.
    return initial ? '/' : null;
  } catch {
    return '/';
  }
}
