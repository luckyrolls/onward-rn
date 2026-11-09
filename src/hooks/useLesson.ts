import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { LessonDetail, SubSegment } from '@/types/domain';

// layout_top was added after database.types.ts was generated — cast at the boundary
interface RawSubSegment {
  id: string;
  title: string | null;
  content: string | null;
  image: string | null;
  sequence: number;
  seg_id: string;
}

export function useLesson(lessonId: string) {
  return useQuery({
    queryKey: ['lesson', lessonId],
    enabled: !!lessonId,
    staleTime: 10 * 60_000,
    retry: 0,
    queryFn: async (): Promise<LessonDetail> => {
      // Step 1: fetch the lesson record
      const { data: lesson, error: lessonError } = await supabase
        .from('lessons')
        .select('id, lesson_name, description, with_quiz, quiz_onboarding_text, quiz_onboarding_image, points, kind, followup_after_days')
        .eq('id', lessonId)
        .maybeSingle();

      if (lessonError) throw lessonError;
      if (!lesson) throw new Error(`Lesson not found: ${lessonId}`);

      // Step 2: fetch segments for this lesson (MVP has 1, but handle multiple safely)
      const { data: segsData, error: segsError } = await supabase
        .from('segments')
        .select('id')
        .eq('lesson_id', lessonId)
        .eq('seg_status', 'complete')
        .order('segment_order', { ascending: true });

      if (segsError) throw segsError;

      const segData = segsData?.[0];
      if (!segData) throw new Error(`No complete segment found for lesson ${lessonId}`);

      // Step 3: fetch sub_segments for that segment
      // layout_top is excluded here — refresh PostgREST schema cache in Supabase if needed
      const { data: ssData, error: ssError } = await supabase
        .from('sub_segments')
        .select('id, title, content, image, sequence, seg_id')
        .eq('seg_id', segData.id)
        .order('sequence', { ascending: true });

      if (ssError) throw ssError;

      const cards: SubSegment[] = (ssData ?? []).map(ss => {
        const raw = ss as unknown as RawSubSegment;
        return {
          id: raw.id,
          title: raw.title,
          content: raw.content,
          image: raw.image,
          sequence: raw.sequence,
          layoutTop: 'text',
        };
      });

      const raw = lesson as { kind?: string; followup_after_days?: number | null };

      return {
        id: lesson.id,
        segmentId: segData.id,
        // Default to 'lesson' on anything unexpected: the activity end card is the
        // behaviour change, so an unknown value should fall back to the ordinary path.
        kind: raw.kind === 'activity' ? 'activity' : 'lesson',
        // null means "I'll do it" must not be offered — POST /finish would 400 with
        // no_followup_configured (contract §10).
        followupAfterDays: raw.followup_after_days ?? null,
        lessonName: lesson.lesson_name ?? '',
        description: lesson.description ?? null,
        withQuiz: lesson.with_quiz ?? false,
        quizOnboardingText: lesson.quiz_onboarding_text ?? null,
        quizOnboardingImage: lesson.quiz_onboarding_image ?? null,
        points: (lesson as any).points ?? 0,
        cards,
      };
    },
  });
}
