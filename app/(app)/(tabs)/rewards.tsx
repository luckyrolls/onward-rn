import { View, Text, Image, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useUserProfile } from '@/hooks/useUserProfile';
import { colors, typography, spacing, radius } from '@/theme';

export default function Rewards() {
  const { data: profile } = useUserProfile();
  const moosies = profile?.moosies ?? 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.hero}>
        <Image
          source={require('../../../assets/icon-cream.png')}
          style={styles.logo}
          resizeMode="contain"
        />

        <View style={styles.countCard}>
          <Text style={styles.countLabel}>Your Moosies</Text>
          <Text style={styles.count}>{moosies.toLocaleString()}</Text>
          <Text style={styles.countSub}>
            {moosies === 1 ? 'point earned' : 'points earned'}
          </Text>
        </View>

        <View style={styles.messageBlock}>
          <Text style={styles.heading}>Rewards are coming</Text>
          <Text style={styles.body}>
            Every lesson you complete and quiz you pass earns you Moosies. Soon you'll be able to redeem them for exclusive perks, content, and more.
          </Text>
          <Text style={styles.body}>Keep learning — your Moosies are accumulating.</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.xl,
  },
  logo: {
    width: 80,
    height: 80,
  },
  countCard: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: radius.lg,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.xxl,
    alignItems: 'center',
    gap: spacing.xs,
    width: '100%',
  },
  countLabel: {
    ...typography.caption,
    color: colors.primaryOnDark,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  count: {
    fontSize: 64,
    fontWeight: '700',
    color: colors.ctaBackground,
    lineHeight: 72,
  },
  countSub: {
    ...typography.body,
    color: colors.primaryOnDark,
  },
  messageBlock: {
    gap: spacing.md,
  },
  heading: {
    ...typography.title,
    color: colors.textOnDark,
    textAlign: 'center',
  },
  body: {
    ...typography.body,
    color: colors.primaryOnDark,
    textAlign: 'center',
    lineHeight: 24,
  },
});
