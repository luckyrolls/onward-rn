import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';
import type { LessonKind, MlpItem } from '@/types/domain';

export function useUpcomingMlp() {
  const { data: userId } = useUserId();

  return useQuery({
    queryKey: ['mlp', 'upcoming', userId],
    enabled: !!userId,
    staleTime: 30_000,
    queryFn: async (): Promise<MlpItem[]> => {
      if (!userId) return [];

      // user_mlp_not_completed is a server-side view that anti-joins user_mlp against
      // completed_items (on user_id + item_id + item_type), applies the per-user mlp_limit
      // from user_configurations, and orders by position. Simpler and correct vs. two queries.
      type MlpRow = {
        item_id: string;
        item_type: string | null;
        item_name: string | null;
        with_quiz: boolean | null;
        task_image: string | null;
        abbreviated_title: string | null;
        track_name: string | null;
        topic_label: string | null;
        topic_color: string | null;
      };

      const { data, error } = await (supabase
        .from('user_mlp_not_completed')
        .select(
          'item_id, item_type, item_name, with_quiz, task_image, abbreviated_title, track_name, topic_label, topic_color'
        )
        .eq('user_id', userId) as unknown as Promise<{ data: MlpRow[] | null; error: unknown }>);

      if (error) throw error;

      const rows: MlpRow[] = data ?? [];

      // Batch fetch descriptions live from source tables — user_mlp.item_description
      // can be stale or unpopulated depending on BuildShip's recompute cycle.
      const lessonIds = rows.flatMap(r => r.item_type === 'lesson' ? [r.item_id] : []);
      const questionnaireIds = rows.flatMap(r => r.item_type === 'questionnaire' ? [r.item_id] : []);

      const [lessonsResult, questResult] = await Promise.all([
        lessonIds.length > 0
          // kind rides along here on purpose: lessons.kind is deliberately NOT on user_mlp
          // (contract invariants 1 and 8), and this batch read already exists for the live
          // descriptions, so the "Do" badge costs no extra round-trip.
          ? supabase.from('lessons').select('id, description, kind').in('id', lessonIds)
          : { data: [] as { id: string; description: string | null; kind: string }[], error: null },
        questionnaireIds.length > 0
          ? supabase.from('questionnaire').select('id, description').in('id', questionnaireIds)
          : { data: [] as { id: string; description: string | null }[], error: null },
      ]);

      const lessonDesc: Record<string, string | null> = {};
      const lessonKind: Record<string, LessonKind> = {};
      for (const l of lessonsResult.data ?? []) {
        lessonDesc[l.id] = l.description;
        // Default to 'lesson' for an unexpected value: a missing badge is better than a
        // wrong one, and the column is NOT NULL with default 'lesson' anyway.
        lessonKind[l.id] = (l as { kind?: string }).kind === 'activity' ? 'activity' : 'lesson';
      }

      const questDesc: Record<string, string | null> = {};
      for (const q of questResult.data ?? []) questDesc[q.id] = q.description;

      return rows.map(row => {
        const description = row.item_type === 'lesson'
          ? (lessonDesc[row.item_id] ?? null)
          : (questDesc[row.item_id] ?? null);

        return {
          id: row.item_id,
          itemId: row.item_id,
          itemType: (row.item_type ?? 'lesson') as 'lesson' | 'questionnaire',
          // Questionnaires are neither read nor done, so they carry no kind.
          kind: row.item_type === 'lesson' ? (lessonKind[row.item_id] ?? 'lesson') : null,
          itemName: row.item_name ?? '',
          itemDescription: description,
          taskImage: row.task_image ?? null,
          abbreviatedTitle: row.abbreviated_title ?? null,
          trackName: row.track_name ?? null,
          withQuiz: row.with_quiz ?? false,
          topicLabel: row.topic_label ?? null,
          topicColor: row.topic_color ?? null,
        };
      });
    },
  });
}
