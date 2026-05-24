import { View, Text, StyleSheet } from 'react-native';
import { colors, typography } from '@/theme';

export default function MlpHome() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>MLP Home</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  text: {
    ...typography.heading,
    color: colors.textPrimary,
  },
});
