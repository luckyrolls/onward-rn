import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';

export interface Child {
  id: string;
  nickname: string | null;
  birthMonth: number | null;
  birthYear: number | null;
  gender: string | null;
}

export function useUserChildren() {
  const { data: userId } = useUserId();

  return useQuery({
    queryKey: ['children', userId],
    enabled: !!userId,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<Child[]> => {
      if (!userId) return [];

      const { data, error } = await supabase
        .from('children')
        .select('id, nickname, birth_month, birth_year, gender')
        .eq('parent_id', userId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      return (data ?? []).map(row => ({
        id: row.id,
        nickname: row.nickname ?? null,
        birthMonth: row.birth_month ?? null,
        birthYear: row.birth_year ?? null,
        gender: row.gender ?? null,
      }));
    },
  });
}
