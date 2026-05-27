import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';
import { logger } from '@/lib/logger';

interface SaveProfileInput {
  displayName?: string;
  lastName?: string;
  gender?: string;
  parentingStatus?: string;
  financials?: string;
  birthDate?: string; // ISO date YYYY-MM-DD
}

export function useSaveUserProfile() {
  const queryClient = useQueryClient();
  const { data: userId } = useUserId();

  return useMutation({
    mutationFn: async (input: SaveProfileInput) => {
      if (!userId) throw new Error('Not authenticated');

      const { data: updated, error } = await supabase
        .from('user')
        .update({
          ...(input.displayName !== undefined && { display_name: input.displayName }),
          ...(input.lastName !== undefined && { name: input.lastName }),
          ...(input.gender !== undefined && { gender: input.gender }),
          ...(input.parentingStatus !== undefined && { parenting_status: input.parentingStatus }),
          ...(input.financials !== undefined && { financials: input.financials }),
          ...(input.birthDate !== undefined && { birth_date: input.birthDate }),
        })
        .eq('id', userId)
        .select('id');

      const { data: { user: authUser } } = await supabase.auth.getUser();
      logger.debug('[useSaveUserProfile] update result', { userId, authUid: authUser?.id, updatedCount: updated?.length, error });
      if (error) throw error;
      if (!updated || updated.length === 0) {
        throw new Error(`Profile update matched no rows for user ${userId} — check RLS or row existence`);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userProfile', userId] });
    },
    onError: (error) => {
      logger.captureException(error, { userId, context: 'saveUserProfile' });
    },
  });
}
