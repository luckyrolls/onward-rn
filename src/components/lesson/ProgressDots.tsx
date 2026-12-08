import { View, StyleSheet } from 'react-native';
import { colors, spacing } from '@/theme';

interface Props {
  total: number;
  current: number;
}

const DOT_SIZE = 6;
const DOT_ACTIVE_WIDTH = 18;

export default function ProgressDots({ total, current }: Props) {
  return (
    <View style={styles.row}>
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={[
            styles.dot,
            i === current && styles.dotActive,
            i < current && styles.dotDone,
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    backgroundColor: colors.border,
  },
  dotActive: {
    width: DOT_ACTIVE_WIDTH,
    borderRadius: DOT_SIZE / 2,
    backgroundColor: colors.secondary,
  },
  dotDone: {
    backgroundColor: colors.borderStrong,
  },
});
