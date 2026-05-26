import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';
import { logger } from '@/lib/logger';

interface SaveProfileInput {
  displayName?: string;
  gender?: string;
  parentingStatus?: string;
  financials?: string;
}

export function useSaveUserProfile() {
  const queryClient = useQueryClient();
  const { data: userId } = useUserId();

  return useMutation({
    mutationFn: async (input: SaveProfileInput) => {
      if (!userId) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('user')
        .update({
          ...(input.displayName !== undefined && { display_name: input.displayName }),
          ...(input.gender !== undefined && { gender: input.gender }),
          ...(input.parentingStatus !== undefined && { parenting_status: input.parentingStatus }),
          ...(input.financials !== undefined && { financials: input.financials }),
        })
        .eq('id', userId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userProfile', userId] });
    },
    onError: (error) => {
      logger.captureException(error, { userId, context: 'saveUserProfile' });
    },
  });
}
