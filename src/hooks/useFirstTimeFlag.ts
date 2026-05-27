import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';
import { logger } from '@/lib/logger';

// Generic hook for any has_seen_* boolean column on the user table.
export function useFirstTimeFlag(column: string) {
  const queryClient = useQueryClient();
  const { data: userId } = useUserId();

  const query = useQuery({
    queryKey: ['firstTimeFlag', column, userId],
    enabled: !!userId,
    staleTime: Infinity,
    queryFn: async (): Promise<boolean> => {
      if (!userId) return false;
      const { data, error } = await (supabase
        .from('user')
        .select(column)
        .eq('id', userId)
        .single() as any);
      if (error) {
        logger.captureException(error, { userId, context: `useFirstTimeFlag:${column}` });
        return false;
      }
      return data?.[column] ?? false;
    },
  });

  const dismiss = useMutation({
    mutationFn: async () => {
      if (!userId) return;
      const { error } = await (supabase
        .from('user')
        .update({ [column]: true } as any)
        .eq('id', userId) as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.setQueryData(['firstTimeFlag', column, userId], true);
    },
    onError: (error) => {
      logger.captureException(error, { userId, context: `dismissFirstTimeFlag:${column}` });
    },
  });

  return {
    hasSeen: query.data ?? false,
    isLoading: query.isLoading,
    dismiss: dismiss.mutate,
  };
}
