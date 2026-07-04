import { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { useUserChildren, type Child } from '@/hooks/useUserChildren';
import ParentUpdateSheet from './ParentUpdateSheet';
import { colors, typography, spacing, radius } from '@/theme';

/**
 * Youngest child = most recent birth (largest year, then month). Nulls sort oldest.
 * The parent update defaults to the youngest child; multi-child families can switch
 * in the sheet.
 */
function pickYoungest(children: Child[]): Child | undefined {
  if (children.length === 0) return undefined;
  return [...children].sort((a, b) => {
    const ay = a.birthYear ?? -Infinity;
    const by = b.birthYear ?? -Infinity;
    if (ay !== by) return by - ay;
    return (b.birthMonth ?? -Infinity) - (a.birthMonth ?? -Infinity);
  })[0];
}

function childName(child: Child | undefined): string {
  return child?.nickname?.trim() || 'your little one';
}

/**
 * Slim, input-shaped entry card pinned near the top of the Upcoming list. Parent-
 * initiated, always available, never demanded — tapping opens the update sheet.
 */
export default function ParentUpdateCard() {
  const { data: children = [] } = useUserChildren();
  const [sheetOpen, setSheetOpen] = useState(false);

  const youngest = pickYoungest(children);

  // Nothing to attribute an update to — don't offer the entry point.
  if (!youngest) return null;

  return (
    <View style={styles.container}>
      <Pressable style={styles.card} onPress={() => setSheetOpen(true)}>
        <Sparkles size={18} color={colors.primary} />
        <Text style={styles.placeholder} numberOfLines={1}>
          What's new with {childName(youngest)}?
        </Text>
      </Pressable>

      <ParentUpdateSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        childOptions={children}
        initialChildId={youngest.id}
      />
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
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  placeholder: {
    ...typography.body,
    color: colors.textSecondary,
    flex: 1,
  },
});
