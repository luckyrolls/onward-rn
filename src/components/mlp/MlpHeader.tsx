import { View, Image, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, Settings } from 'lucide-react-native';
import { colors, spacing } from '@/theme';

const UNREAD_COUNT = 0;

export default function MlpHeader() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Image
        source={require('../../../assets/wordmark.png')}
        style={styles.wordmark}
        resizeMode="contain"
      />
      <View style={styles.actions}>
        <View style={styles.bellWrap}>
          <Bell color={colors.textOnDark} size={22} strokeWidth={1.5} />
          {UNREAD_COUNT > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{UNREAD_COUNT}</Text>
            </View>
          )}
        </View>
        <Pressable hitSlop={8} onPress={() => router.push('/settings')}>
          <Settings color={colors.textOnDark} size={22} strokeWidth={1.5} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: colors.primary,
  },
  wordmark: { height: 28, width: 100 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  bellWrap: { position: 'relative' },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: colors.ctaBackground,
    borderRadius: 999,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 18,
    color: colors.ctaText,
  },
});
