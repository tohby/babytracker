import AsyncStorage from '@react-native-async-storage/async-storage';

import { authedRequest } from '@/lib/auth/tokens';
import type { Baby } from '@/lib/onboarding/endpoints';

/** `owner` added the baby; `caregiver` logs and edits; `viewer` only sees. */
export type BabyRole = 'owner' | 'caregiver' | 'viewer';
export type InviteRole = Exclude<BabyRole, 'owner'>;

/** `baby_ids`: which of the owner's babies (that you can see) this person is on, for removing them from all. */
export type BabyMember = { id: number; name: string; avatar_url: string | null; role: BabyRole; joined_at: string | null; baby_ids?: string[] };

/** A baby an invite shares (one invite can cover twins or siblings). */
export type InviteBaby = { id: string; name: string };

/** An open invite, as the owner sees it. `email` is null for link-only invites. `babies`: every baby it shares, main first. */
export type BabyInvite = { id: string; baby_id: string; babies?: InviteBaby[]; role: InviteRole; email: string | null; code: string; url: string; expires_at: string; created_at: string };

/** What an invitee sees before joining. */
export type InvitePreview = {
  baby: { id: string; name: string; birth_date: string };
  /** Every baby the invite shares, main first (older servers send only `baby`). */
  babies?: { id: string; name: string; birth_date: string }[];
  invited_by: { name: string } | null;
  role: InviteRole;
  expires_at: string;
  already_member: boolean;
};

const baby = (id: string) => `/v1/babies/${encodeURIComponent(id)}`;
const invite = (code: string) => `/v1/invites/${encodeURIComponent(normalizeInviteCode(code))}`;

/** Sharing a baby (api/routes/api.php, M4). */
export const familyApi = {
  members: (babyId: string) => authedRequest<{ data: BabyMember[] }>(`${baby(babyId)}/members`),
  /** `family`: also from every other baby of this baby's owner they're on (twins, siblings). */
  removeMember: (babyId: string, userId: number, family = false) =>
    authedRequest<void>(`${baby(babyId)}/members/${userId}${family ? '?family=1' : ''}`, { method: 'DELETE' }),

  invites: (babyId: string) => authedRequest<{ data: BabyInvite[] }>(`${baby(babyId)}/invites`),
  /** With an email the API sends the invite there too; without, it's a link to share. `alsoBabyIds` adds twins or siblings. */
  createInvite: (babyId: string, role: InviteRole, email?: string, alsoBabyIds: string[] = []) =>
    authedRequest<{ data: BabyInvite }>(`${baby(babyId)}/invites`, {
      method: 'POST',
      body: { role, ...(email ? { email } : {}), ...(alsoBabyIds.length ? { baby_ids: alsoBabyIds } : {}) },
    }),
  resendInvite: (babyId: string, inviteId: string) => authedRequest<{ data: BabyInvite }>(`${baby(babyId)}/invites/${inviteId}/resend`, { method: 'POST' }),
  cancelInvite: (babyId: string, inviteId: string) => authedRequest<void>(`${baby(babyId)}/invites/${inviteId}`, { method: 'DELETE' }),

  preview: (code: string) => authedRequest<{ data: InvitePreview }>(invite(code)),
  /** `data` is the main baby (or the first joined); `babies` every baby joined. */
  accept: (code: string) => authedRequest<{ data: Baby; babies?: Baby[] }>(`${invite(code)}/accept`, { method: 'POST' }),
};

export const INVITE_CODE_LENGTH = 10;

/** Uppercase and drop spaces/dashes, as the API does. */
export function normalizeInviteCode(code: string) {
  return code.replace(/[^a-z0-9]/gi, '').toUpperCase();
}

/** "K7PX4MQ29T" → "K7PX4-MQ29T", easier to read aloud. */
export function formatInviteCode(code: string) {
  const c = normalizeInviteCode(code);
  return c.length > 5 ? `${c.slice(0, 5)}-${c.slice(5)}` : c;
}

/** The code from `nappa://invite/CODE`, `https://…/invite/CODE` or `/invite/CODE`, else null. */
export function inviteCodeFromPath(path: string): string | null {
  const match = /(?:^|\/)invite\/([A-Za-z0-9-]+)\/?(?:[?#].*)?$/.exec(path);
  if (!match) return null;
  const code = normalizeInviteCode(match[1]);
  return code.length === INVITE_CODE_LENGTH ? code : null;
}

// An invite link opened before sign-in (or before the app was installed and set up) waits here,
// on disk, until the user is signed in; then the root layout opens it.
const PENDING_KEY = 'nappa.pendingInvite';
let pending: string | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
AsyncStorage.getItem(PENDING_KEY)
  .then((v) => {
    if (v && !pending) {
      pending = v;
      emit();
    }
  })
  .catch(() => {});

export const pendingInvite = {
  get: () => pending,
  set(code: string) {
    pending = code;
    AsyncStorage.setItem(PENDING_KEY, code).catch(() => {});
    emit();
  },
  clear() {
    if (pending === null) return;
    pending = null;
    AsyncStorage.removeItem(PENDING_KEY).catch(() => {});
    emit();
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
