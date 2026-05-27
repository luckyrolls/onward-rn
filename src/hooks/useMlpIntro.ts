import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';
import { logger } from '@/lib/logger';

export function useMlpIntro() {
  const queryClient = useQueryClient();
  const { data: userId } = useUserId();

  const query = useQuery({
    queryKey: ['mlpIntro', userId],
    enabled: !!userId,
    staleTime: Infinity,
    queryFn: async (): Promise<boolean> => {
      if (!userId) return false;
      const { data, error } = await (supabase
        .from('user')
        .select('has_seen_mlp_intro')
        .eq('id', userId)
        .single() as any);
      if (error) {
        logger.captureException(error, { userId, context: 'useMlpIntro' });
        return false;
      }
      return data?.has_seen_mlp_intro ?? false;
    },
  });

  const dismiss = useMutation({
    mutationFn: async () => {
      if (!userId) return;
      const { error } = await (supabase
        .from('user')
        .update({ has_seen_mlp_intro: true } as any)
        .eq('id', userId) as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.setQueryData(['mlpIntro', userId], true);
    },
    onError: (error) => {
      logger.captureException(error, { userId, context: 'dismissMlpIntro' });
    },
  });

  return {
    hasSeenIntro: query.data ?? false,
    isLoading: query.isLoading,
    dismiss: dismiss.mutate,
  };
}
