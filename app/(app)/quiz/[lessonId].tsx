import { useState } from 'react';
import { View, Text, ScrollView, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuiz } from '@/hooks/useQuiz';
import { useLesson } from '@/hooks/useLesson';
import { useCompleteLesson } from '@/hooks/useCompleteLesson';
import { useUserProfile } from '@/hooks/useUserProfile';
import { useAchievementMoment } from '@/hooks/useAchievements';
import AnswerOption from '@/components/quiz/AnswerOption';
import ProgressBar from '@/components/lesson/ProgressBar';
import QuizCompletionOverlay from '@/components/quiz/QuizCompletionOverlay';
import { colors, typography, spacing } from '@/theme';

export default function QuizScreen() {
  const { lessonId, segmentId } = useLocalSearchParams<{ lessonId: string; segmentId: string }>();
  const router = useRouter();

  const { data: questions, isLoading, error } = useQuiz(segmentId ?? '');
  const { data: lesson } = useLesson(lessonId ?? ''); // cache hit — already loaded by lesson screen
  const { mutate: completeLesson } = useCompleteLesson();
  const { mark: markAchievements, line: achievementLine } = useAchievementMoment();
  const { data: profile } = useUserProfile();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCompletion, setShowCompletion] = useState(false);
  const [pointsEarned, setPointsEarned] = useState(0);

  const question = questions?.[currentIndex];
  const isAnswered = selectedId !== null;
  const isLast = currentIndex === (questions?.length ?? 1) - 1;
  const progress = questions ? (currentIndex + (isAnswered ? 1 : 0)) / questions.length : 0;

  const handleSelect = (answerId: string) => {
    if (isAnswered) return;
    setSelectedId(answerId);
  };

  const handleNext = () => {
    if (isLast) {
      if (lesson) {
        // Optimistic: assume first completion so the overlay shows points immediately.
        // Corrected to 0 in onSuccess if this turns out to be a retake.
        setPointsEarned(lesson.points);
        // Before the completion is sent: what is earned now is the "before" that the
        // overlay compares against.
        markAchievements();
        completeLesson(
          {
            lessonId: lesson.id,
            lessonName: lesson.lessonName,
            description: lesson.description,
            withQuiz: true,
          },
          {
            onSuccess: ({ wasAlreadyCompleted }) => {
              if (wasAlreadyCompleted) setPointsEarned(0);
            },
          }
        );
      }
      setShowCompletion(true);
    } else {
      setSelectedId(null);
      setCurrentIndex(i => i + 1);
    }
  };

  const selectedAnswer = question?.answers.find(a => a.id === selectedId);
  const isCorrect = selectedAnswer?.isCorrect ?? false;

  const getAnswerState = (answerId: string, answerIsCorrect: boolean) => {
    if (!isAnswered) return 'idle';
    if (answerId === selectedId) return isCorrect ? 'correct' : 'incorrect';
    if (answerIsCorrect) return 'correct';
    return 'dimmed';
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <Pressable hitSlop={12} onPress={() => router.back()}>
            <ArrowLeft color={colors.textOnDark} size={22} strokeWidth={1.5} />
          </Pressable>
          <Text style={styles.headerTitle}>Quick check</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.centered}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (error || !questions || questions.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <Pressable hitSlop={12} onPress={() => router.back()}>
            <ArrowLeft color={colors.textOnDark} size={22} strokeWidth={1.5} />
          </Pressable>
          <Text style={styles.headerTitle}>Quick check</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.centered}>
          <Text style={styles.errorText}>
            {error ? 'Could not load this quick check.' : 'No questions available.'}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Pressable hitSlop={12} onPress={() => router.back()}>
          <ArrowLeft color={colors.textOnDark} size={22} strokeWidth={1.5} />
        </Pressable>
        <Text style={styles.headerTitle}>
          Question {currentIndex + 1} of {questions.length}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ProgressBar progress={progress} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.questionText}>{question?.questionText}</Text>

        <View style={styles.answers}>
          {question?.answers.map(answer => (
            <AnswerOption
              key={answer.id}
              text={answer.answerText}
              state={getAnswerState(answer.id, answer.isCorrect)}
              onPress={() => handleSelect(answer.id)}
            />
          ))}
        </View>

        {isAnswered && (
          <View style={[styles.feedback, isCorrect ? styles.feedbackCorrect : styles.feedbackIncorrect]}>
            <Text style={styles.feedbackLabel}>
              {isCorrect ? 'Correct!' : 'Not quite.'}
            </Text>
            {selectedAnswer?.response !== null && selectedAnswer?.response !== undefined && (
              <Text style={styles.feedbackText}>{selectedAnswer.response}</Text>
            )}
          </View>
        )}
      </ScrollView>

      {isAnswered && (
        <View style={styles.nextWrap}>
          <Pressable
            style={({ pressed }) => [styles.nextButton, pressed && styles.nextButtonPressed]}
            onPress={handleNext}
          >
            <Text style={styles.nextButtonText}>
              {isLast ? 'Finish' : 'Next question'}
            </Text>
          </Pressable>
        </View>
      )}

      <QuizCompletionOverlay
        visible={showCompletion}
        pointsEarned={pointsEarned}
        totalMoosies={profile?.moosies ?? 0}
        achievementLine={achievementLine}
        onContinue={() => router.back()}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  headerTitle: {
    ...typography.heading,
    color: colors.textOnDark,
    flex: 1,
  },
  headerSpacer: { width: 22 },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  scroll: { flex: 1 },
  content: {
    padding: spacing.xl,
    gap: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  questionText: {
    ...typography.title,
    color: colors.textPrimary,
  },
  answers: {
    gap: spacing.md,
  },
  feedback: {
    borderRadius: 10,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  feedbackCorrect: {
    backgroundColor: colors.successBackground,
    borderLeftWidth: 4,
    borderLeftColor: colors.success,
  },
  feedbackIncorrect: {
    backgroundColor: colors.errorBackground,
    borderLeftWidth: 4,
    borderLeftColor: colors.error,
  },
  feedbackLabel: {
    ...typography.heading,
    color: colors.textPrimary,
  },
  feedbackText: {
    ...typography.body,
    color: colors.textPrimary,
  },
  nextWrap: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  nextButton: {
    backgroundColor: colors.ctaBackground,
    borderRadius: 999,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  nextButtonPressed: {
    backgroundColor: colors.ctaPressed,
  },
  nextButtonText: {
    ...typography.button,
    color: colors.ctaText,
  },
});
