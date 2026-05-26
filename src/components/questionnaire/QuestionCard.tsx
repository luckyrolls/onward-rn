import { View, Text, Image, ScrollView, StyleSheet } from 'react-native';
import type { QuestionnaireQuestion } from '@/types/domain';
import AnswerOption from './AnswerOption';
import Button from '@/components/ui/Button';
import { colors, typography, spacing } from '@/theme';

interface Props {
  question: QuestionnaireQuestion;
  selectedAnswerId: string | null;
  onSelectAnswer: (id: string) => void;
  onContinue: () => void;
  isContinueLoading?: boolean;
  progress: { current: number; total: number };
}

export default function QuestionCard({
  question,
  selectedAnswerId,
  onSelectAnswer,
  onContinue,
  isContinueLoading,
  progress,
}: Props) {
  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.progressLabel}>
          Question {progress.current} of {progress.total}
        </Text>

        <Text style={styles.questionText}>{question.questionText}</Text>

        {question.imageUrl !== null && (
          <Image
            source={{ uri: question.imageUrl }}
            style={styles.image}
            resizeMode="cover"
          />
        )}

        <View style={styles.answers}>
          {question.answers.map(answer => (
            <AnswerOption
              key={answer.id}
              id={answer.id}
              text={answer.answerText}
              selected={selectedAnswerId === answer.id}
              onSelect={onSelectAnswer}
            />
          ))}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label="Continue"
          onPress={onContinue}
          disabled={selectedAnswerId === null}
          loading={isContinueLoading}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.xl,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  progressLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  questionText: {
    ...typography.title,
    color: colors.textPrimary,
  },
  image: {
    width: '100%',
    height: 200,
    borderRadius: 10,
  },
  answers: {
    gap: spacing.md,
  },
  footer: {
    padding: spacing.xl,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
});
