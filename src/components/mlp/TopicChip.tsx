import { View, Text, StyleSheet } from 'react-native';
import { colors, typography } from '@/theme';

interface Props {
  label: string | null | undefined;
  color: string | null | undefined;
}

export default function TopicChip({ label, color }: Props) {
  if (!label) return null;

  const textColor = color ?? colors.primary;
  const bgColor = color ? `${color}2E` : `${colors.primary}2E`; // hex + ~18% alpha

  return (
    <View style={[styles.pill, { backgroundColor: bgColor }]}>
      <Text style={[styles.label, { color: textColor }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  label: {
    ...typography.caption,
    fontWeight: '600',
  },
});
