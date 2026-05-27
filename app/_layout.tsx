import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Stack, useRouter, useSegments, useRootNavigationState } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
import { useUserProfile } from '@/hooks/useUserProfile';

// Screens inside (onboarding) that belong before authentication.
// A signed-in user with incomplete onboarding should be forwarded past these.
const PRE_AUTH_SCREENS = new Set(['index', 'problem', 'solution', 'verify']);

function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const segments = useSegments();
  const navState = useRootNavigationState();
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  // useUserProfile shares the ['userProfile', userId] React Query cache with
  // useCompleteOnboarding. When completeOnboarding invalidates that key, this
  // query refetches automatically and the routing effect re-fires with fresh data.
  const { data: profile, isLoading: profileLoading } = useUserProfile();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!navState?.key) return;
    if (session === undefined) return;
    if (session && profileLoading) return; // wait for profile fetch before routing

    const inOnboarding = segments[0] === '(onboarding)';
    const inAuth = segments[0] === '(auth)';
    const onPreAuthScreen = segments.some(s => PRE_AUTH_SCREENS.has(s as string));

    logger.debug('[AuthGuard] routing effect fired', {
      navStateKey: navState?.key,
      segments,
      inOnboarding,
      onPreAuthScreen,
      onboardingComplete: profile?.onboardingComplete,
      hasSession: !!session,
    });

    if (!session) {
      if (!inOnboarding && !inAuth) {
        router.replace('/(onboarding)' as any);
      }
      return;
    }

    if (!profile?.onboardingComplete) {
      // Signed in but onboarding not done. Allow any screen inside (onboarding)
      // except pre-auth screens (welcome, problem, solution, verify).
      const willRedirect = !inOnboarding || onPreAuthScreen;
      logger.debug('[AuthGuard] incomplete branch', { inOnboarding, onPreAuthScreen, willRedirect });
      if (willRedirect) {
        router.replace('/(onboarding)/info/name' as any);
      }
      return;
    }

    // Fully authenticated + onboarding complete — send to app if still in onboarding/auth
    if (inOnboarding || inAuth) {
      router.replace('/(app)' as any);
    }
  }, [session, profile, profileLoading, segments, router, navState]);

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
