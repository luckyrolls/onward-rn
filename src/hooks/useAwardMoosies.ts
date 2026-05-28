import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';
import { logger } from '@/lib/logger';

export function useAwardMoosies() {
  const queryClient = useQueryClient();
  const { data: userId } = useUserId();

  return useMutation({
    mutationFn: async (points: number) => {
      if (!userId || points <= 0) return;

      const { data: userData } = await (supabase
        .from('user')
        .select('moosies')
        .eq('id', userId)
        .single() as any);

      const { error } = await (supabase
        .from('user')
        .update({ moosies: (userData?.moosies ?? 0) + points } as any)
        .eq('id', userId) as any);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userProfile', userId] });
    },
    onError: (error) => {
      logger.captureException(error, { userId, context: 'useAwardMoosies' });
    },
  });
}
