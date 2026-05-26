import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';

export interface UserProfile {
  id: string;
  displayName: string | null;
  gender: string | null;
  parentingStatus: string | null;
  financials: string | null;
  onboardingComplete: boolean;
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
        .select('id, display_name, gender, parenting_status, financials, onboarding_complete')
        .eq('id', userId)
        .single() as any);

      if (error) throw error;
      if (!data) return null;

      return {
        id: data.id,
        displayName: data.display_name ?? null,
        gender: data.gender ?? null,
        parentingStatus: data.parenting_status ?? null,
        financials: data.financials ?? null,
        onboardingComplete: data.onboarding_complete ?? true,
      };
    },
  });
}
