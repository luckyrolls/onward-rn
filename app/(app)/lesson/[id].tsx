import { useEffect, useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, Image, StyleSheet, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, { useSharedValue, withTiming, runOnJS } from 'react-native-reanimated';
import { ArrowLeft } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLesson } from '@/hooks/useLesson';
import { useCompleteLesson } from '@/hooks/useCompleteLesson';
import { useFirstTimeFlag } from '@/hooks/useFirstTimeFlag';
import { useAchievementMoment } from '@/hooks/useAchievements';
import ProgressDots from '@/components/lesson/ProgressDots';
import ProgressBar from '@/components/lesson/ProgressBar';
import SubSegmentCard from '@/components/lesson/SubSegmentCard';
import CompletionCard from '@/components/lesson/CompletionCard';
import ActivityEndCard from '@/components/lesson/ActivityEndCard';
import LessonIntroOverlay from '@/components/lesson/LessonIntroOverlay';
import { colors, spacing, typography } from '@/theme';

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { width } = useWindowDimensions();

  const { data: lesson, isLoading, error } = useLesson(id ?? '');
  const { mutate: completeLesson } = useCompleteLesson();
  const { mark: markAchievements, line: achievementLine } = useAchievementMoment();
  const { hasSeen: hasSeenIntro, isLoading: introLoading, dismiss: dismissIntro } = useFirstTimeFlag('has_seen_lesson_intro');

  const [currentIndex, setCurrentIndex] = useState(0);
  const [showCompletion, setShowCompletion] = useState(false);
  const [completionFired, setCompletionFired] = useState(false);

  const opacity = useSharedValue(1);

  // Prefetch every card's image up front so forward navigation never briefly shows
  // the previous card's image while the next one loads. RN's <Image> keeps the last
  // image until a new URI finishes loading; without a warm cache that stale image
  // fades in on an unseen card (seen cards are already cached, hence no flash there).
  useEffect(() => {
    if (!lesson) return;
    for (const card of lesson.cards) {
      if (card.image) Image.prefetch(card.image);
    }
  }, [lesson]);

  const fadeToIndex = (newIndex: number) => {
    opacity.value = withTiming(0, { duration: 150 }, (finished) => {
      'worklet';
      if (finished) {
        runOnJS(setCurrentIndex)(newIndex);
        opacity.value = withTiming(1, { duration: 150 });
      }
    });
  };

  const fadeToCompletion = () => {
    opacity.value = withTiming(0, { duration: 150 }, (finished) => {
      'worklet';
      if (finished) {
        runOnJS(setShowCompletion)(true);
        opacity.value = withTiming(1, { duration: 150 });
      }
    });
  };

  const goNext = () => {
    if (!lesson) return;
    if (showCompletion) return;
    if (currentIndex < lesson.cards.length - 1) {
      fadeToIndex(currentIndex + 1);
    } else if (!completionFired) {
      setCompletionFired(true);
      // An ACTIVITY never completes locally: POST /activities/:id/finish owns the
      // completed_items insert and the user_lesson_progress upsert (migration 115, F42),
      // and it pays the award. Writing here would race the route and pay the wrong amount.
      if (!lesson.withQuiz && lesson.kind !== 'activity') {
        // Before the completion is sent: what is earned now is the "before" that the
        // completion card compares against.
        markAchievements();
        completeLesson({ lessonId: lesson.id, lessonName: lesson.lessonName, description: lesson.description, withQuiz: lesson.withQuiz });
      }
      fadeToCompletion();
    }
  };

  const goPrev = () => {
    if (showCompletion) {
      opacity.value = withTiming(0, { duration: 150 }, (finished) => {
        'worklet';
        if (finished) {
          runOnJS(setShowCompletion)(false);
          opacity.value = withTiming(1, { duration: 150 });
        }
      });
      return;
    }
    if (currentIndex > 0) {
      fadeToIndex(currentIndex - 1);
    }
  };

  const tapGesture = Gesture.Tap()
    .runOnJS(true)
    .onEnd((e) => {
      if (e.x < width * 0.2) {
        goPrev();
      } else if (e.x > width * 0.8) {
        goNext();
      }
    });

  const composed = Gesture.Simultaneous(tapGesture, Gesture.Native());

  const handleContinue = () => {
    if (!lesson) return;
    // Activities end on their own card, so they never hand off to a quiz. See the note in
    // the render below.
    if (lesson.kind !== 'activity' && lesson.withQuiz && lesson.segmentId) {
      router.replace(`/(app)/quiz/${lesson.id}?segmentId=${lesson.segmentId}&points=${lesson.points}`);
    } else {
      router.back();
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <Pressable hitSlop={12} onPress={() => router.back()}>
            <ArrowLeft color={colors.textOnDark} size={22} strokeWidth={1.5} />
          </Pressable>
        </View>
        <View style={styles.centered}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (error || !lesson) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <Pressable hitSlop={12} onPress={() => router.back()}>
            <ArrowLeft color={colors.textOnDark} size={22} strokeWidth={1.5} />
          </Pressable>
        </View>
        <View style={styles.centered}>
          <Text style={styles.errorText}>Could not load this guide.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const totalCards = lesson.cards.length;
  const progress = showCompletion ? 1 : (currentIndex + 1) / totalCards;
  const currentCard = lesson.cards[currentIndex];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Pressable hitSlop={12} onPress={() => router.back()}>
          <ArrowLeft color={colors.textOnDark} size={22} strokeWidth={1.5} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {lesson.lessonName}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      {!showCompletion && (
        <ProgressDots total={totalCards} current={currentIndex} />
      )}

      <GestureDetector gesture={composed}>
        <View style={styles.cardArea}>
          {showCompletion ? (
            <Animated.View style={{ opacity }}>
              {/* An activity gets the three-choice card instead. It is shown even if the
                  activity also carries a quiz: /finish owns the completion, so routing to
                  the quiz would skip the only surface that can record the follow-up. No
                  activity is authored with a quiz today — flagged rather than guessed at. */}
              {lesson.kind === 'activity' ? (
                <ActivityEndCard
                  lessonId={lesson.id}
                  followupAfterDays={lesson.followupAfterDays}
                  onContinue={() => router.back()}
                />
              ) : (
                <CompletionCard
                  lessonName={lesson.lessonName}
                  withQuiz={lesson.withQuiz}
                  achievementLine={lesson.withQuiz ? null : achievementLine}
                  onContinue={handleContinue}
                />
              )}
            </Animated.View>
          ) : currentCard !== undefined ? (
            <SubSegmentCard card={currentCard} opacity={opacity} />
          ) : null}
        </View>
      </GestureDetector>

      <ProgressBar progress={progress} />

      {!introLoading && !hasSeenIntro && (
        <LessonIntroOverlay visible onDismiss={dismissIntro} />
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
  headerSpacer: {
    width: 22,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  cardArea: {
    flex: 1,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
});
