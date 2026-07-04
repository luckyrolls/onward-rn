import { useState, useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import OnboardingStep from '@/components/onboarding/OnboardingStep';
import OptionPicker from '@/components/onboarding/OptionPicker';
import { useDemographicQuestions } from '@/hooks/useDemographicQuestions';
import { useSaveDemographicResponse } from '@/hooks/useSaveDemographicResponse';
import { colors, typography, spacing } from '@/theme';

/**
 * Data-driven demographic step. Pages through every active demographic_question
 * (in sort_order) and records each answer to user_demographic_responses. The
 * screen never references a specific question_key — adding or removing a
 * demographic question is a DB change, no app change required.
 */
export default function DemographicsScreen() {
  const router = useRouter();
  const { data: questions, isLoading, error } = useDemographicQuestions();
  const { mutateAsync: saveResponse, isPending } = useSaveDemographicResponse();

  const [index, setIndex] = useState(0);
  // questionId -> selected answerId
  const [selections, setSelections] = useState<Record<string, string>>({});

  // No demographic questions configured — nothing to ask, move on.
  useEffect(() => {
    if (questions && questions.length === 0) {
      router.replace('/(onboarding)/info/children');
    }
  }, [questions, router]);

  if (isLoading || (questions && questions.length === 0)) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </SafeAreaView>
    );
  }

  if (error || !questions) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.errorText}>
          Couldn't load these questions. Please check your connection and try again.
        </Text>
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
    setSelections((prev) => ({ ...prev, [question.id]: answer.id }));
  };

  const handleNext = async () => {
    if (!selectedAnswerId) return;
    await saveResponse({ questionId: question.id, answerId: selectedAnswerId });
    if (isLast) {
      router.push('/(onboarding)/info/children');
    } else {
      setIndex((i) => i + 1);
    }
  };

  return (
    <OnboardingStep
      stepLabel={`Step 3 of 5 · Question ${index + 1} of ${questions.length}`}
      heading={question.promptText}
      subheading={question.helpText ?? undefined}
      onNext={handleNext}
      nextDisabled={!selectedAnswerId}
      loading={isPending}
    >
      <OptionPicker
        options={question.answers.map((a) => a.displayText)}
        selected={selectedText}
        onSelect={handleSelect}
      />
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
  },
  errorText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
