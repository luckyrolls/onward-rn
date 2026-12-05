import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';

export interface UserProfile {
  id: string;
  displayName: string | null;
  lastName: string | null;
  email: string | null;
  gender: string | null;
  birthDate: string | null;
  parentingStatus: string | null;
  financials: string | null;
  onboardingComplete: boolean;
  moosies: number;
}

export function useUserProfile() {
  const { data: userId } = useUserId();

  return useQuery({
    queryKey: ['userProfile', userId],
    enabled: !!userId,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<UserProfile | null> => {
      if (!userId) return null;

      const { data, error } = await (supabase
        .from('user')
        .select('id, display_name, name, email, gender, birth_date, parenting_status, financials, onboarding_complete, moosies')
        .eq('id', userId)
        .single() as any);

      if (error) throw error;
      if (!data) return null;

      return {
        id: data.id,
        displayName: data.display_name ?? null,
        lastName: data.name ?? null,
        email: data.email ?? null,
        gender: data.gender ?? null,
        birthDate: data.birth_date ?? null,
        parentingStatus: data.parenting_status ?? null,
        financials: data.financials ?? null,
        // No `?? true` fallback: the column is NOT NULL, so there is no null to absorb.
        // The old fallback failed open on purpose — a null read as `false` bounces an
        // onboarded user back into onboarding (app/_layout.tsx:74) — which is exactly why
        // this line is only safe while the column stays NOT NULL.
        onboardingComplete: data.onboarding_complete,
        moosies: data.moosies ?? 0,
      };
    },
  });
}
