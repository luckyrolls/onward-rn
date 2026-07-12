import { Text, Image, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import Markdown from 'react-native-markdown-display';
import type { SubSegment } from '@/types/domain';
import { colors, typography, spacing, radius } from '@/theme';

interface Props {
  card: SubSegment;
  opacity: SharedValue<number>;
}

const markdownStyles = {
  body: { ...typography.body, color: colors.textPrimary },
  heading1: { ...typography.title, color: colors.textPrimary, marginBottom: spacing.sm },
  heading2: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  heading3: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.xs },
  paragraph: { ...typography.body, color: colors.textPrimary, marginBottom: spacing.sm },
  strong: { fontWeight: '700' as const },
  em: { fontStyle: 'italic' as const },
  bullet_list: { marginBottom: spacing.sm },
  ordered_list: { marginBottom: spacing.sm },
  list_item: { ...typography.body, color: colors.textPrimary },
  link: { color: colors.primary },
  blockquote: {
    backgroundColor: colors.accentBackground,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
    paddingLeft: spacing.md,
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
};

export default function SubSegmentCard({ card, opacity }: Props) {
  const { height } = useWindowDimensions();
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View style={[styles.card, { minHeight: height * 0.55 }, animatedStyle]}>
      {card.image !== null && (
        <Image
          key={card.image}
          source={{ uri: card.image }}
          style={styles.image}
          resizeMode="cover"
        />
      )}
      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.textContent}
        showsVerticalScrollIndicator={false}
      >
        {card.title !== null && (
          <Text style={styles.title}>{card.title}</Text>
        )}
        {card.content !== null && (
          <Markdown style={markdownStyles}>{card.content}</Markdown>
        )}
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    marginHorizontal: spacing.xl,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  image: {
    width: '100%',
    height: 220,
  },
  scrollArea: {
    flex: 1,
  },
  textContent: {
    padding: spacing.xl,
    gap: spacing.md,
  },
  title: {
    ...typography.title,
    color: colors.textPrimary,
  },
});
