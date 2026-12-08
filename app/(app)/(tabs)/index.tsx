import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MlpHeader from '@/components/mlp/MlpHeader';
import NextAchievementLine from '@/components/mlp/NextAchievementLine';
import StreakRow from '@/components/mlp/StreakRow';
import FollowupsOverlay from '@/components/mlp/FollowupsOverlay';
import MlpTabs from '@/components/mlp/MlpTabs';
import MlpIntroOverlay from '@/components/mlp/MlpIntroOverlay';
import { useMlpIntro } from '@/hooks/useMlpIntro';
import { colors } from '@/theme';

export default function MlpHome() {
  const { hasSeenIntro, isLoading, dismiss } = useMlpIntro();
  const introShowing = !isLoading && !hasSeenIntro;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <MlpHeader />
      <NextAchievementLine />
      <StreakRow />
      <MlpTabs />
      {introShowing && <MlpIntroOverlay visible onDismiss={dismiss} />}
      {/* Over the plan, never a row in it: a follow-up is not part of `user_mlp`
          (contract invariants 1, 8). Mounted only once the intro is out of the way, so
          the two overlays can never stack; it then asks once per launch, if anything is
          due, and otherwise renders nothing. */}
      {!isLoading && !introShowing && <FollowupsOverlay />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
});
