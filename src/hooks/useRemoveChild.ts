import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';

export function useRemoveChild() {
  const queryClient = useQueryClient();
  const { data: userId } = useUserId();

  return useMutation({
    mutationFn: async (childId: string) => {
      if (!userId) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('children')
        .delete()
        .eq('id', childId)
        .eq('parent_id', userId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['children', userId] });
    },
  });
}
