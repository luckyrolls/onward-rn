import { View, StyleSheet } from 'react-native';
import { colors } from '@/theme';

interface Props {
  progress: number; // 0–1
}

export default function ProgressBar({ progress }: Props) {
  return (
    <View style={styles.track}>
      <View style={[styles.fill, { flex: progress }]} />
      <View style={{ flex: 1 - progress }} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 3,
    flexDirection: 'row',
    backgroundColor: colors.tint,
  },
  fill: {
    backgroundColor: colors.secondary,
  },
});
