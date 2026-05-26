import { View, Text, Image, ScrollView, StyleSheet } from 'react-native';
import Button from '@/components/ui/Button';
import { colors, typography, spacing, radius } from '@/theme';

// TODO(v1): Show a custom closing message based on the user's score. Requires a new column or
// table for per-score-range user-facing copy (questionnaire_response.response is BuildShip-facing).

interface Props {
  image?: string | null;
  heading: string;
  body?: string | null;
  ctaLabel: string;
  onCta: () => void;
  ctaLoading?: boolean;
  secondaryMessage?: string | null;
}

export default function IntroOutroCard({
  image,
  heading,
  body,
  ctaLabel,
  onCta,
  ctaLoading,
  secondaryMessage,
}: Props) {
  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {image !== null && image !== undefined && (
        <Image source={{ uri: image }} style={styles.image} resizeMode="cover" />
      )}

      <View style={styles.textBlock}>
        <Text style={styles.heading}>{heading}</Text>
        {body !== null && body !== undefined && (
          <Text style={styles.body}>{body}</Text>
        )}
      </View>

      <View style={styles.ctaBlock}>
        <Button
          label={ctaLabel}
          onPress={onCta}
          loading={ctaLoading}
        />
        {secondaryMessage !== null && secondaryMessage !== undefined && (
          <Text style={styles.secondaryMessage}>{secondaryMessage}</Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: spacing.xl,
    gap: spacing.xl,
  },
  image: {
    width: '100%',
    height: 220,
    borderRadius: radius.lg,
  },
  textBlock: {
    gap: spacing.md,
  },
  heading: {
    ...typography.title,
    color: colors.textPrimary,
  },
  body: {
    ...typography.body,
    color: colors.textSecondary,
  },
  ctaBlock: {
    gap: spacing.md,
    alignItems: 'center',
  },
  secondaryMessage: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
