import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export function useUserId() {
  return useQuery({
    queryKey: ['auth', 'userId'],
    staleTime: Infinity,
    queryFn: async (): Promise<string | null> => {
      const { data, error } = await supabase.auth.getUser();
      if (error) throw error;
      return data.user?.id ?? null;
    },
  });
}
