import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';

interface AddChildInput {
  nickname: string;
  birthMonth: number;
  birthYear: number;
  gender: string;
}

export function useAddChild() {
  const queryClient = useQueryClient();
  const { data: userId } = useUserId();

  return useMutation({
    mutationFn: async (input: AddChildInput) => {
      if (!userId) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('children')
        .insert({
          parent_id: userId,
          nickname: input.nickname,
          birth_month: input.birthMonth,
          birth_year: input.birthYear,
          gender: input.gender,
        })
        .select('id')
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['children', userId] });
    },
  });
}
