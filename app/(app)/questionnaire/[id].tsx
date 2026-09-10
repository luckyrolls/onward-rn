import { useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { X } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuestionnaire } from '@/hooks/useQuestionnaire';
import { useQuestionnaireProgress } from '@/hooks/useQuestionnaireProgress';
import { useRecordAnswer } from '@/hooks/useRecordAnswer';
import { useUpdateQuestionnaireProgress } from '@/hooks/useUpdateQuestionnaireProgress';
import { useFinishQuestionnaire } from '@/hooks/useFinishQuestionnaire';
import { useUserId } from '@/hooks/useUserId';
import IntroOutroCard from '@/components/questionnaire/IntroOutroCard';
import QuestionCard from '@/components/questionnaire/QuestionCard';
import QuestionnaireIntroOverlay from '@/components/questionnaire/QuestionnaireIntroOverlay';
import ErrorView from '@/components/ui/ErrorView';
import { useFirstTimeFlag } from '@/hooks/useFirstTimeFlag';
import { colors, typography, spacing } from '@/theme';

type Phase = 'onboarding' | 'questions' | 'closing';

export default function QuestionnaireScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: userId } = useUserId();

  const { data: questionnaire, isLoading: qLoading, error: qError, userMessage: qMessage, refetch: qRefetch } = useQuestionnaire(id ?? '');
  const { data: progress, isLoading: pLoading } = useQuestionnaireProgress(id ?? '');

  const { hasSeen: hasSeenIntro, isLoading: introLoading, dismiss: dismissIntro } = useFirstTimeFlag('has_seen_questionnaire_intro');
  const { mutate: recordAnswer } = useRecordAnswer();
  const { mutate: updateProgress } = useUpdateQuestionnaireProgress();
  const { mutate: finishQuestionnaire, isPending: isFinishing, error: finishError } = useFinishQuestionnaire();

  const [phase, setPhase] = useState<Phase>('onboarding');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [finishErrorMessage, setFinishErrorMessage] = useState<string | null>(null);

  const isLoading = qLoading || pLoading;

  // Derive resume state from progress once data is available.
  // Check-ins are recurring and re-ask by design, so we never resume them from
  // saved progress — a saved index may no longer map to the same question set.
  // Always start check-ins at question 0; diagnostic resume behavior is unchanged.
  const isCheckin = questionnaire?.kind === 'checkin';
  const isResuming = !isCheckin && !!progress && !progress.complete && progress.questionsAnswered > 0;
  const resumeIndex = isResuming ? progress.questionsAnswered : 0;

  const handleOnboardingCta = () => {
    setCurrentIndex(resumeIndex);
    setPhase('questions');
  };

  const currentQuestion = questionnaire?.questions[currentIndex];
  const selectedAnswerId = currentQuestion ? (selections[currentQuestion.questionId] ?? null) : null;

  const handleSelectAnswer = (answerId: string) => {
    if (!currentQuestion || !userId || !questionnaire) return;
    const answer = currentQuestion.answers.find(a => a.id === answerId);
    if (!answer) return;

    setSelections(prev => ({ ...prev, [currentQuestion.questionId]: answerId }));

    // Live save — fire-and-forget
    recordAnswer({
      userId,
      questionnaireId: questionnaire.id,
      questionId: currentQuestion.questionId,
      answerId,
      score: answer.score,
    });
  };

  const handleContinue = () => {
    if (!questionnaire) return;
    const nextAnswered = currentIndex + 1;

    // Update progress on Continue tap
    updateProgress({ questionnaireId: questionnaire.id, questionsAnswered: nextAnswered });

    if (currentIndex < questionnaire.questions.length - 1) {
      setCurrentIndex(nextAnswered);
    } else {
      setPhase('closing');
    }
  };

  const handleFinish = () => {
    if (!questionnaire) return;
    setFinishErrorMessage(null);

    finishQuestionnaire(
      {
        questionnaireId: questionnaire.id,
        questionnaire,
        totalQuestions: questionnaire.questions.length,
        selections,
      },
      {
        onSuccess: () => router.replace('/(app)/(tabs)'),
        // Typed `unknown` on purpose: React Query declares this as Error, but what we
        // actually throw here is often a Supabase PostgrestError — a plain object that
        // carries `message` without being an Error instance. Narrowing from unknown
        // reads that message in both cases.
        onError: (err: unknown) => {
          const msg = (err as Record<string, unknown>)?.message as string | undefined;
          setFinishErrorMessage(msg ?? 'Something went wrong. Please try again.');
        },
      }
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <View style={styles.headerSpacer} />
          <Pressable hitSlop={12} onPress={() => router.back()}>
            <X color={colors.textOnDark} size={22} strokeWidth={1.5} />
          </Pressable>
        </View>
        <View style={styles.centered}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (qError || !questionnaire) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <View style={styles.headerSpacer} />
          <Pressable hitSlop={12} onPress={() => router.back()}>
            <X color={colors.textOnDark} size={22} strokeWidth={1.5} />
          </Pressable>
        </View>
        <ErrorView
          message={qMessage ?? 'Something went wrong. Please try again.'}
          onRetry={qRefetch}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {questionnaire.questionnaireName}
        </Text>
        <Pressable hitSlop={12} onPress={() => router.back()}>
          <X color={colors.textOnDark} size={22} strokeWidth={1.5} />
        </Pressable>
      </View>

      {phase === 'onboarding' && (
        <IntroOutroCard
          image={questionnaire.onboardingImage}
          heading={questionnaire.questionnaireName}
          body={questionnaire.onboardingText}
          ctaLabel={isResuming ? 'Continue where I left off' : 'Get started'}
          onCta={handleOnboardingCta}
        />
      )}

      {phase === 'questions' && currentQuestion !== undefined && (
        <QuestionCard
          question={currentQuestion}
          selectedAnswerId={selectedAnswerId}
          onSelectAnswer={handleSelectAnswer}
          onContinue={handleContinue}
          progress={{ current: currentIndex + 1, total: questionnaire.questions.length }}
        />
      )}

      {phase === 'closing' && (
        <>
          <IntroOutroCard
            heading="All done!"
            body="Thanks for completing the questionnaire. We're updating your learning path."
            ctaLabel={finishErrorMessage !== null ? 'Try again' : 'Done'}
            onCta={handleFinish}
            ctaLoading={isFinishing}
            secondaryMessage={
              isFinishing
                ? 'Updating your learning path…'
                : finishErrorMessage !== null
                ? "We couldn't update your learning path right now. We'll try again next time you open the app."
                : null
            }
          />
          {finishErrorMessage !== null && !isFinishing && (
            <View style={styles.skipWrap}>
              <Pressable onPress={() => router.replace('/(app)/(tabs)')}>
                <Text style={styles.skipText}>Go home anyway</Text>
              </Pressable>
            </View>
          )}
        </>
      )}
      {!introLoading && !hasSeenIntro && (
        <QuestionnaireIntroOverlay visible onDismiss={dismissIntro} />
      )}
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
    justifyContent: 'space-between',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  headerTitle: {
    ...typography.heading,
    color: colors.textOnDark,
    flex: 1,
    marginRight: spacing.md,
  },
  headerSpacer: { flex: 1 },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipWrap: {
    alignItems: 'center',
    paddingBottom: spacing.xl,
  },
  skipText: {
    ...typography.caption,
    color: colors.textSecondary,
    textDecorationLine: 'underline',
  },
});
