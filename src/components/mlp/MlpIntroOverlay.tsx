import { useRef, useState } from 'react';
import {
  Modal, View, Text, Pressable, ScrollView,
  useWindowDimensions, StyleSheet,
} from 'react-native';
// RN 0.88's strict TypeScript API types ScrollView as a function component, so the ref
// holds a ScrollViewInstance rather than the component type.
import type { ScrollViewInstance } from 'react-native';
import { colors, typography, spacing, radius } from '@/theme';

interface Props {
  visible: boolean;
  onDismiss: () => void;
}

const SLIDES = [
  {
    emoji: '🗺️',
    heading: 'Your personalized roadmap',
    body: 'Welcome to your Master Learning Path. Think of this as your personalized daily roadmap for parenting confidence.',
  },
  {
    emoji: '📚',
    heading: 'Curated just for your child',
    body: 'No endless searching. We serve up short, expert-approved safety lessons and quick quizzes tailored precisely to your child\'s age.',
  },
  {
    emoji: '✨',
    heading: 'It grows with your baby',
    body: 'As your baby grows or you answer quick milestones, your MLP automatically shifts to give you exactly what you need next.',
  },
] as const;

export default function MlpIntroOverlay({ visible, onDismiss }: Props) {
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  function handleScroll(x: number) {
    const index = Math.round(x / width);
    setActiveIndex(index);
  }

  function handleNext() {
    const next = activeIndex + 1;
    scrollRef.current?.scrollTo({ x: next * width, animated: true });
    setActiveIndex(next);
  }

  const isLast = activeIndex === SLIDES.length - 1;

  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent>
      <View style={styles.container}>
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={e => handleScroll(e.nativeEvent.contentOffset.x)}
          style={styles.pager}
        >
          {SLIDES.map((slide, i) => (
            <View key={i} style={[styles.slide, { width }]}>
              <View style={styles.emojiWrap}>
                <Text style={styles.emoji}>{slide.emoji}</Text>
              </View>
              <Text style={styles.heading}>{slide.heading}</Text>
              <Text style={styles.body}>{slide.body}</Text>
            </View>
          ))}
        </ScrollView>

        {/* Dots */}
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View key={i} style={[styles.dot, i === activeIndex && styles.dotActive]} />
          ))}
        </View>

        {/* Action */}
        <View style={styles.footer}>
          {isLast ? (
            <Pressable style={styles.ctaButton} onPress={onDismiss}>
              <Text style={styles.ctaText}>Let's Do It</Text>
            </Pressable>
          ) : (
            <Pressable style={styles.nextButton} onPress={handleNext}>
              <Text style={styles.nextText}>Next</Text>
            </Pressable>
          )}
          {!isLast && (
            <Pressable onPress={onDismiss} hitSlop={12}>
              <Text style={styles.skipText}>Skip</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
    justifyContent: 'space-between',
    paddingBottom: spacing.xxl + spacing.lg,
  },
  pager: {
    flex: 1,
  },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
    gap: spacing.xl,
  },
  emojiWrap: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 56,
  },
  heading: {
    ...typography.title,
    color: colors.textOnDark,
    textAlign: 'center',
  },
  body: {
    ...typography.body,
    color: colors.primaryOnDark,
    textAlign: 'center',
    lineHeight: 26,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.xl,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  dotActive: {
    backgroundColor: colors.ctaBackground,
    width: 20,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
    alignItems: 'center',
  },
  ctaButton: {
    backgroundColor: colors.ctaBackground,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    width: '100%',
  },
  ctaText: {
    ...typography.button,
    color: colors.ctaText,
  },
  nextButton: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    width: '100%',
  },
  nextText: {
    ...typography.button,
    color: colors.textOnDark,
  },
  skipText: {
    ...typography.caption,
    color: colors.primaryOnDark,
    textDecorationLine: 'underline',
  },
});
