import { View, Text, StyleSheet } from 'react-native';
import { colors, typography, spacing } from '@/theme';

interface Props {
  featureName: string;
}

export default function ComingSoon({ featureName }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>{featureName} is coming soon!</Text>
      <Text style={styles.body}>We're working on something great. Check back later.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.lg,
    backgroundColor: colors.background,
  },
  heading: {
    ...typography.title,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  body: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
