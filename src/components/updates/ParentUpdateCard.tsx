import { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { PenLine } from 'lucide-react-native';
import ParentUpdateSheet, { UPDATE_PROMPT } from './ParentUpdateSheet';
import { colors, typography, spacing, radius } from '@/theme';

/**
 * Input-shaped entry card at the top of the path. Always there, never demanded — tapping
 * it opens the update sheet. The file keeps its inherited name; there is no parent and no
 * child in onward, and the update is about the person themself.
 */
export default function ParentUpdateCard() {
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <View style={styles.container}>
      <Pressable
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
        onPress={() => setSheetOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={UPDATE_PROMPT}
        accessibilityHint="Opens a box to write an update"
      >
        <PenLine size={20} color={colors.primary} />
        <Text style={styles.placeholder}>{UPDATE_PROMPT}</Text>
      </Pressable>

      <ParentUpdateSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    // The coral left edge (Mark, 2026-12-08). An edge only: the text sits on the surface.
    borderLeftWidth: 4,
    borderLeftColor: colors.highlight,
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  cardPressed: {
    backgroundColor: colors.accentBackground,
  },
  placeholder: {
    ...typography.body,
    color: colors.textSecondary,
    flex: 1,
  },
});
