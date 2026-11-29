import { useCallback, useEffect, useState } from 'react';
import type { TFunction } from 'i18next';

import { ApiError, NetworkError } from '@/lib/api';
import { familyApi, type BabyInvite, type BabyMember } from '@/lib/family';

type FamilyState = { babyId: string | null; members: BabyMember[] | null; invites: BabyInvite[]; failed: boolean };

// Bumped after an invite is made in the sheet, so the Family tab underneath shows it.
const listeners = new Set<() => void>();
export function refreshFamily() {
  listeners.forEach((l) => l());
}

/**
 * Who is on a baby's logs, and (for the owner) the invites still waiting. Online only:
 * sharing needs the server anyway.
 */
export function useFamily(babyId: string | undefined, isOwner: boolean) {
  const [state, setState] = useState<FamilyState>({ babyId: null, members: null, invites: [], failed: false });
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    listeners.add(reload);
    return () => {
      listeners.delete(reload);
    };
  }, [reload]);

  useEffect(() => {
    if (!babyId) return;
    let cancelled = false;
    Promise.all([familyApi.members(babyId), isOwner ? familyApi.invites(babyId) : Promise.resolve({ data: [] as BabyInvite[] })])
      .then(([members, invites]) => {
        if (!cancelled) setState({ babyId, members: members.data, invites: invites.data, failed: false });
      })
      .catch(() => {
        if (!cancelled) setState((s) => ({ ...s, failed: true }));
      });
    return () => {
      cancelled = true;
    };
  }, [babyId, isOwner, version]);

  // A switch to another baby shows nothing (not the last baby's people) until its list arrives.
  const current = state.babyId === babyId;
  return {
    members: current ? state.members : null,
    invites: current ? state.invites : [],
    loading: !current && !state.failed,
    failed: state.failed,
    reload,
  };
}

/** Turn a family/invite API failure into a translated sentence (`family` namespace). */
export function familyErrorMessage(t: TFunction<'family'>, error: unknown, name: string): string {
  if (error instanceof NetworkError) return t('errors.network');
  if (error instanceof ApiError) {
    if (error.code === 'validation_failed' && error.fields.email) return t('errors.email');
    if (error.code === 'invite_limit_reached') return t('errors.invite_limit_reached', { max: Number(error.details.max ?? 10) });
    if (error.code === 'already_member') return t('errors.already_member', { name });
    if (error.code === 'invite_self') return t('errors.invite_self');
    if (error.status === 429) return t('errors.too_many_requests');
  }
  return t('errors.generic');
}
