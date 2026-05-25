import { SafeAreaView, StyleSheet } from 'react-native';
import ComingSoon from '@/components/shared/ComingSoon';
import { colors } from '@/theme';

export default function Rewards() {
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ComingSoon featureName="Rewards" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
});
