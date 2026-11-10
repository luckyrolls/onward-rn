import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserId } from './useUserId';
import { useFollowups } from './useFollowups';
import type { MlpItem } from '@/types/domain';

export function useCompletedItems() {
  const { data: userId } = useUserId();
  const { data: followups } = useFollowups();

  const query = useQuery({
    queryKey: ['completed', userId],
    enabled: !!userId,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<MlpItem[]> => {
      if (!userId) return [];

      const { data, error } = await supabase
        .from('completed_items')
        .select('id, item_id, item_type, item_name, with_quiz, task_image, abbreviated_title, lesson_id, questionnaire_id')
        .eq('user_id', userId)
        .order('id', { ascending: false })
        .limit(50);

      if (error) throw error;

      const rows = data ?? [];

      // Batch fetch descriptions from source tables — completed_items.item_description
      // has a stale DB default so we always read live from the source.
      const lessonIds = rows.flatMap(r => r.lesson_id ? [r.lesson_id] : []);
      const questionnaireIds = rows.flatMap(r => r.questionnaire_id ? [r.questionnaire_id] : []);

      const [lessonsResult, questResult] = await Promise.all([
        lessonIds.length > 0
          ? supabase.from('lessons').select('id, description').in('id', lessonIds)
          : { data: [] as { id: string; description: string | null }[], error: null },
        questionnaireIds.length > 0
          ? supabase.from('questionnaire').select('id, description').in('id', questionnaireIds)
          : { data: [] as { id: string; description: string | null }[], error: null },
      ]);

      const lessonDesc: Record<string, string | null> = {};
      for (const l of lessonsResult.data ?? []) lessonDesc[l.id] = l.description;

      const questDesc: Record<string, string | null> = {};
      for (const q of questResult.data ?? []) questDesc[q.id] = q.description;

      return rows.map(row => {
        const description = row.lesson_id
          ? (lessonDesc[row.lesson_id] ?? null)
          : row.questionnaire_id
            ? (questDesc[row.questionnaire_id] ?? null)
            : null;

        return {
          id: String(row.id),
          itemId: row.item_id ?? '',
          itemType: (row.item_type ?? 'lesson') as 'lesson' | 'questionnaire',
          // No kind here: this list doesn't batch-read `lessons` the way the plan does, and
          // a Do/Read badge on already-completed items isn't part of this slice.
          kind: null,
          itemName: row.item_name || row.abbreviated_title || 'Lesson',
          itemDescription: description,
          taskImage: row.task_image ?? null,
          abbreviatedTitle: row.abbreviated_title ?? null,
          trackName: null,
          withQuiz: row.with_quiz ?? false,
          topicLabel: null,
          topicColor: null,
        };
      });
    },
  });

  // An ACTIVITY writes completed_items the moment any choice is made, so it would otherwise
  // appear here while the user still owes the doing. Exclude anything whose follow-up is
  // `committed` (still pending, including a lapsed one, since lapsed is derived from a
  // committed row) or `skipped` (declined, so never "completed" in the user's eyes). An
  // activity shows up here only once it is `done`.
  //
  // KNOWN GAP: /activity-followups/recent returns resolved rows for 14 days only, so a
  // `skipped` row older than that drops out and its activity reappears here. Committed rows
  // are always returned, so the pending case is reliable. Fixing the skipped case needs a
  // server-side change, not a client one.
  const pendingOrDeclined = new Set(
    (followups ?? [])
      .filter(({ row }) => row.status === 'committed' || row.status === 'skipped')
      .map(({ row }) => row.lesson_id)
  );

  const data = query.data?.filter(
    item => !(item.itemType === 'lesson' && pendingOrDeclined.has(item.itemId))
  );

  return { ...query, data };
}
