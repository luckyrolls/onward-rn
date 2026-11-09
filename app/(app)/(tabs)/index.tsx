import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MlpHeader from '@/components/mlp/MlpHeader';
import StreakRow from '@/components/mlp/StreakRow';
import FollowupsCard from '@/components/mlp/FollowupsCard';
import MlpTabs from '@/components/mlp/MlpTabs';
import MlpIntroOverlay from '@/components/mlp/MlpIntroOverlay';
import { useMlpIntro } from '@/hooks/useMlpIntro';
import { colors } from '@/theme';

export default function MlpHome() {
  const { hasSeenIntro, isLoading, dismiss } = useMlpIntro();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <MlpHeader />
      <StreakRow />
      {/* Above the plan and outside the tabs: a follow-up is never part of the plan
          (contract invariants 1, 8). Hides itself when there is nothing to show. */}
      <FollowupsCard />
      <MlpTabs />
      {!isLoading && !hasSeenIntro && (
        <MlpIntroOverlay visible onDismiss={dismiss} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
});
