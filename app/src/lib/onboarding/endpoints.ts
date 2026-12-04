import { authedRequest } from '@/lib/auth/tokens';
import type { FeedingMethod } from '@/lib/onboarding/answers';

export type Baby = {
  id: string;
  name: string;
  birth_date: string;
  timezone: string;
  feeding_method: FeedingMethod | null;
  usual_wake_time: string | null;
  /** Shared by twins (or triplets); null for a single baby. */
  twin_group: string | null;
  role?: string;
};

type BabyInput = {
  name: string;
  birth_date: string;
  timezone: string;
  feeding_method: FeedingMethod | null;
  usual_wake_time?: string | null;
  /** Link the new baby as a twin of this one (create only). */
  twin_of?: string;
  /** Give everyone on this baby (caregivers and viewers) the same access to the new one (create only). */
  share_from?: string;
};

/** Profile, baby and onboarding progress (api/routes/api.php). */
export const onboardingApi = {
  listBabies: () => authedRequest<{ data: Baby[] }>('/v1/babies'),

  createBaby: (body: BabyInput) => authedRequest<{ data: Baby }>('/v1/babies', { method: 'POST', body }),

  updateBaby: (id: string, body: Partial<BabyInput>) =>
    authedRequest<{ data: Baby }>(`/v1/babies/${id}`, { method: 'PATCH', body }),

  /** Take a baby out of its twin group (a pair is cleared on both sides). Logs are kept. */
  unlinkTwin: (id: string) => authedRequest<{ data: Baby }>(`/v1/babies/${id}/twin`, { method: 'DELETE' }),

  saveProgress: (lastStep: string) =>
    authedRequest<{ data: { last_step: string; completed_at: string | null } }>('/v1/onboarding', {
      method: 'PUT',
      body: { last_step: lastStep },
    }),

  complete: () =>
    authedRequest<{ data: { last_step: string; completed_at: string | null } }>('/v1/onboarding/complete', {
      method: 'POST',
    }),
};
