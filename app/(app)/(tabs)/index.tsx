import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MlpHeader from '@/components/mlp/MlpHeader';
import StreakRow from '@/components/mlp/StreakRow';
import MlpTabs from '@/components/mlp/MlpTabs';
import { colors } from '@/theme';

export default function MlpHome() {
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <MlpHeader />
      <StreakRow />
      <MlpTabs />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
});
