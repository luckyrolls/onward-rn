import { SafeAreaView, StyleSheet } from 'react-native';
import ComingSoon from '@/components/shared/ComingSoon';
import { colors } from '@/theme';

export default function Toolbox() {
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ComingSoon featureName="Toolbox" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
});
