import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';
import { triggerMlpRecompute } from '@/lib/orchestration';
import { logger } from '@/lib/logger';

export function useCompleteOnboarding() {
  const queryClient = useQueryClient();
  const { data: userId } = useUserId();

  return useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error('Not authenticated');

      const { error } = await (supabase
        .from('user')
        .update({ onboarding_complete: true } as any)
        .eq('id', userId) as any);

      if (error) throw error;

      // Best-effort — trigger BuildShip to compute the initial MLP for this user
      try {
        await triggerMlpRecompute(userId);
      } catch (err) {
        logger.captureException(err, { userId, context: 'completeOnboarding' });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userProfile', userId] });
      queryClient.invalidateQueries({ queryKey: ['mlp', 'upcoming', userId] });
    },
  });
}
