import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Stack, useRouter, useSegments, useRootNavigationState } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

type OnboardingStatus = 'loading' | 'complete' | 'incomplete';

function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const segments = useSegments();
  const navState = useRootNavigationState();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [onboardingStatus, setOnboardingStatus] = useState<OnboardingStatus>('loading');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      // Reset onboarding status when auth state changes so we re-check
      setOnboardingStatus('loading');
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session === undefined) return;

    if (!session) {
      setOnboardingStatus('complete'); // sentinel — routing handled below
      return;
    }

    const userId = session.user.id;
    (supabase.from('user').select('onboarding_complete').eq('id', userId).single() as any)
      .then(({ data, error }: { data: any; error: any }) => {
        if (error || !data) {
          setOnboardingStatus('incomplete');
          return;
        }
        setOnboardingStatus(data.onboarding_complete !== false ? 'complete' : 'incomplete');
      });
  }, [session]);

  useEffect(() => {
    if (!navState?.key) return; // navigator not mounted yet — too early to navigate
    if (session === undefined || onboardingStatus === 'loading') return;

    const inOnboarding = segments[0] === '(onboarding)';
    const inApp = segments[0] === '(app)';
    const inAuth = segments[0] === '(auth)';

    if (!session) {
      // No session — go to onboarding welcome unless already there or in auth
      if (!inOnboarding && !inAuth) {
        router.replace('/(onboarding)' as any);
      }
      return;
    }

    if (onboardingStatus === 'incomplete') {
      // Has session but hasn't completed onboarding.
      // Redirect to info/name from anywhere outside the info section
      // (covers: not in onboarding at all, or still on pre-auth screens like verify/welcome).
      const inInfoSection = segments.includes('info');
      if (!inOnboarding || !inInfoSection) {
        router.replace('/(onboarding)/info/name' as any);
      }
      return;
    }

    // Fully authenticated + onboarding complete — send to app if still in onboarding/auth
    if (inOnboarding || inAuth) {
      router.replace('/(app)' as any);
    }
  }, [session, onboardingStatus, segments, router]);

  return <>{children}</>;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AuthGuard>
            <Stack screenOptions={{ headerShown: false }} />
          </AuthGuard>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
