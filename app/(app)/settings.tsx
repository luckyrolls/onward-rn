import { useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { queryClient } from '@/lib/queryClient';
import { useUserProfile } from '@/hooks/useUserProfile';
import { colors, typography, spacing, radius } from '@/theme';

export default function Settings() {
  const router = useRouter();
  const { data: profile } = useUserProfile();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    await supabase.auth.signOut();
    queryClient.clear();
    router.replace('/(onboarding)' as any);
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>
        <Pressable hitSlop={8} onPress={() => router.back()}>
          <Text style={styles.closeText}>Close</Text>
        </Pressable>
      </View>

      <View style={styles.body}>
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Account</Text>
          <Pressable style={styles.menuRow} onPress={() => router.push('/(app)/profile' as any)}>
            <View style={styles.menuRowContent}>
              <Text style={styles.menuRowTitle}>About me</Text>
              <Text style={styles.menuRowSub}>
                {profile?.displayName ?? profile?.email ?? '—'}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textDisabled} />
          </Pressable>
          <Pressable style={styles.menuRow} onPress={() => router.push('/(app)/children' as any)}>
            <View style={styles.menuRowContent}>
              <Text style={styles.menuRowTitle}>Children</Text>
              <Text style={styles.menuRowSub}>Add or update your children's info</Text>
            </View>
            <ChevronRight size={18} color={colors.textDisabled} />
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Session</Text>
          <View style={styles.menuRow}>
            <View style={styles.menuRowContent}>
              <Text style={styles.menuRowTitle}>Signed in as</Text>
              <Text style={styles.menuRowSub}>{profile?.email ?? '—'}</Text>
            </View>
          </View>
        </View>

        <Pressable
          style={[styles.signOutButton, signingOut && styles.buttonDisabled]}
          onPress={handleSignOut}
          disabled={signingOut}
        >
          {signingOut
            ? <ActivityIndicator color={colors.ctaText} />
            : <Text style={styles.signOutText}>Sign out</Text>
          }
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { ...typography.title, color: colors.textPrimary },
  closeText: { ...typography.body, color: colors.primary },
  body: { padding: spacing.xl, gap: spacing.xl },
  section: { gap: spacing.sm },
  sectionLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  menuRowContent: { flex: 1, gap: 2 },
  menuRowTitle: { ...typography.body, color: colors.textPrimary },
  menuRowSub: { ...typography.caption, color: colors.textSecondary },
  signOutButton: {
    backgroundColor: colors.ctaBackground,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.5 },
  signOutText: { ...typography.button, color: colors.ctaText },
});
