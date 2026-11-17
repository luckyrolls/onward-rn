import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { BreathingScreen } from '@/components/moment/BreathingScreen';
import { GroundingScreen } from '@/components/moment/GroundingScreen';
import { momentColors } from '@/components/moment/MomentFrame';
import { PondScreen } from '@/components/moment/PondScreen';

/** One Take a Moment activity, full screen, with its own always-visible way to leave. */
export default function MomentActivity() {
  const { activity } = useLocalSearchParams<{ activity: string }>();
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/moment'));

  return (
    <SafeAreaView style={s.screen} edges={['top', 'bottom']}>
      {activity === 'pond' ? (
        <PondScreen onLeave={leave} />
      ) : activity === 'grounding' ? (
        <GroundingScreen onLeave={leave} />
      ) : (
        <BreathingScreen onLeave={leave} />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: momentColors.bg },
});
