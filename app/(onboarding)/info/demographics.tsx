import { useState, useEffect, useRef, useCallback } from 'react';
import { Text, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import OnboardingStep from '@/components/onboarding/OnboardingStep';
import OptionPicker from '@/components/onboarding/OptionPicker';
import ErrorView from '@/components/ui/ErrorView';
import { useDemographicQuestions } from '@/hooks/useDemographicQuestions';
import { useSaveDemographicResponse } from '@/hooks/useSaveDemographicResponse';
import { useCompleteOnboarding } from '@/hooks/useCompleteOnboarding';
import { colors, typography, spacing } from '@/theme';

/**
 * Data-driven demographic step, and the LAST step of onboarding. Pages through every
 * active demographic_question (in sort_order) and records each answer to
 * user_demographic_responses. The screen never references a specific question_key —
 * adding or removing a question is a DB change, no app change required.
 *
 * This screen owns the one call that finishes onboarding (`useCompleteOnboarding`): after
 * the last answer, or straight away when no questions are configured. Nothing after it
 * may be required of the user — a step that could not be passed here would leave
 * `onboarding_complete` false and the root guard would send them back to the start on
 * every launch.
 */
export default function DemographicsScreen() {
  const router = useRouter();
  const { data: questions, isLoading, error, refetch } = useDemographicQuestions();
  const { mutateAsync: saveResponse, isPending: isSaving } = useSaveDemographicResponse();
  const { mutate: completeOnboarding, isPending: isFinishing } = useCompleteOnboarding();

  const [index, setIndex] = useState(0);
  // questionId -> selected answerId
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [saveFailed, setSaveFailed] = useState(false);
  const [finishFailed, setFinishFailed] = useState(false);
  // Stays true after success so the question does not flash back for the frame between
  // the mutation settling and the navigation landing.
  const [finished, setFinished] = useState(false);

  const finish = useCallback(() => {
    setFinishFailed(false);
    completeOnboarding(undefined, {
      onSuccess: () => {
        setFinished(true);
        router.replace('/(app)' as any);
      },
      onError: () => setFinishFailed(true),
    });
  }, [completeOnboarding, router]);

  // No demographic questions configured — nothing to ask, so onboarding is complete.
  // The ref keeps this to one attempt: a failure is retried by the user, not by a
  // re-render.
  const autoFinishStarted = useRef(false);
  const noQuestions = questions !== undefined && questions.length === 0;
  useEffect(() => {
    if (noQuestions && !autoFinishStarted.current) {
      autoFinishStarted.current = true;
      finish();
    }
  }, [noQuestions, finish]);

  if (finishFailed) {
    return (
      <SafeAreaView style={styles.center}>
        <ErrorView
          message="We couldn't finish setting up your account. Please check your connection and try again."
          onRetry={finish}
        />
      </SafeAreaView>
    );
  }

  if (isLoading || noQuestions || isFinishing || finished) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator color={colors.primary} />
        {/* Finishing waits on the first build of the path, which can take a little while
            when the server has been idle. Say so, rather than show a bare spinner. */}
        {(noQuestions || isFinishing || finished) && (
          <Text style={styles.waitText}>Setting up your path…</Text>
        )}
      </SafeAreaView>
    );
  }

  if (error || !questions) {
    return (
      <SafeAreaView style={styles.center}>
        <ErrorView
          message="We couldn't load these questions. Please check your connection and try again."
          onRetry={() => { void refetch(); }}
        />
      </SafeAreaView>
    );
  }

  const question = questions[index];
  if (!question) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </SafeAreaView>
    );
  }

  const selectedAnswerId = selections[question.id] ?? null;
  const selectedText =
    question.answers.find((a) => a.id === selectedAnswerId)?.displayText ?? null;
  const isLast = index === questions.length - 1;

  const handleSelect = (text: string) => {
    const answer = question.answers.find((a) => a.displayText === text);
    if (!answer) return;
    setSaveFailed(false);
    setSelections((prev) => ({ ...prev, [question.id]: answer.id }));
  };

  const handleNext = async () => {
    if (!selectedAnswerId) return;
    setSaveFailed(false);
    try {
      await saveResponse({ questionId: question.id, answerId: selectedAnswerId });
    } catch {
      // The hook has already logged it. Stay on the question and say so — a silent
      // failure here looks like a dead Continue button.
      setSaveFailed(true);
      return;
    }
    if (isLast) {
      finish();
    } else {
      setIndex((i) => i + 1);
    }
  };

  return (
    <OnboardingStep
      stepLabel={`Step 3 of 3 · Question ${index + 1} of ${questions.length}`}
      heading={question.promptText}
      subheading={question.helpText ?? undefined}
      onNext={handleNext}
      nextDisabled={!selectedAnswerId}
      loading={isSaving}
    >
      <OptionPicker
        options={question.answers.map((a) => a.displayText)}
        selected={selectedText}
        onSelect={handleSelect}
      />
      {saveFailed && (
        <Text style={styles.saveError}>
          {"Error: we couldn't save your answer. Please check your connection and try again."}
        </Text>
      )}
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.lg,
  },
  waitText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  saveError: {
    ...typography.body,
    color: colors.error,
    fontWeight: '600',
  },
});
