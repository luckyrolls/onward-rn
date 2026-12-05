import { ActivityIndicator, Pressable, Text, StyleSheet } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { colors, typography, spacing, radius } from '@/theme';

type Variant = 'primary' | 'secondary' | 'ghost';

interface Props {
  label: string;
  variant?: Variant;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  /** What a screen reader says, when the visible label isn't enough on its own. */
  accessibilityLabel?: string;
  /** Less side padding, for rows of several buttons. */
  compact?: boolean;
}

export default function Button({ label, variant = 'primary', onPress, disabled, loading, accessibilityLabel, compact }: Props) {
  const isDisabled = disabled === true || loading === true;
  const variantStyle = VARIANT_STYLES[variant];

  return (
    <Pressable
      style={({ pressed }) => [
        styles.base,
        compact && styles.compact,
        variantStyle.base,
        isDisabled && styles.disabled,
        pressed && !isDisabled && variantStyle.pressed,
      ]}
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading === true }}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'primary' ? colors.ctaText : colors.primary}
          size="small"
        />
      ) : (
        <Text style={[styles.label, variantStyle.label]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  compact: {
    paddingHorizontal: spacing.lg,
  },
  primary: {
    backgroundColor: colors.ctaBackground,
  },
  primaryPressed: {
    backgroundColor: colors.ctaPressed,
  },
  primaryLabel: {
    color: colors.ctaText,
  },
  secondary: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  secondaryPressed: {
    backgroundColor: colors.accentBackground,
  },
  secondaryLabel: {
    color: colors.primary,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  ghostPressed: {
    backgroundColor: colors.accentBackground,
  },
  ghostLabel: {
    color: colors.primary,
  },
  disabled: {
    opacity: 0.45,
  },
  label: {
    ...typography.button,
  },
});

// Variant → style lookup, declared after `styles` so it can reference it.
// Indexing `styles` by a template-literal key (`${variant}Pressed`) instead unions
// every entry in the sheet, including the label styles, so a TextStyle ends up in a
// position that only accepts ViewStyle. Naming the three families explicitly keeps
// them apart and makes an unhandled variant a compile error rather than undefined.
const VARIANT_STYLES: Record<
  Variant,
  { base: ViewStyle; pressed: ViewStyle; label: TextStyle }
> = {
  primary: { base: styles.primary, pressed: styles.primaryPressed, label: styles.primaryLabel },
  secondary: {
    base: styles.secondary,
    pressed: styles.secondaryPressed,
    label: styles.secondaryLabel,
  },
  ghost: { base: styles.ghost, pressed: styles.ghostPressed, label: styles.ghostLabel },
};
