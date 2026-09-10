import { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { Stack, useRouter, useSegments, useRootNavigationState } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
import { useUserProfile } from '@/hooks/useUserProfile';
import { colors } from '@/theme';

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
  const { data: profile } = useUserProfile();

  // Auth/profile still settling. NOTE: we can't rely on useUserProfile's isLoading —
  // it's disabled until useUserId resolves, and a *disabled* query reports
  // isLoading:false, so a signed-in user has a window where profile is still
  // undefined but "not loading". Gate on `profile === undefined` instead, or the
  // guard routes to onboarding before the real onboardingComplete is known.
  const resolving = session === undefined || (!!session && profile === undefined);

  // Once resolved, an onboarded user sitting in the onboarding stack is about to be
  // redirected to (app) by the effect below — keep the splash up across that one
  // frame so no onboarding screen flashes before the redirect lands.
  const redirectingToApp =
    !resolving && !!session && !!profile?.onboardingComplete && segments[0] === '(onboarding)';
  const showSplash = resolving || redirectingToApp;

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!navState?.key) return;
    if (resolving) return; // wait until auth + (for signed-in users) profile are known

    const inOnboarding = segments[0] === '(onboarding)';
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
      if (!inOnboarding) {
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

    // Fully authenticated + onboarding complete — send to app if still in onboarding
    if (inOnboarding) {
      router.replace('/(app)' as any);
    }
  }, [session, profile, resolving, segments, router, navState]);

  // Keep the navigator mounted (the routing effect needs navState + router) but
  // mask the resolving window with a neutral splash so no onboarding screen flashes
  // through before we know where to send the user.
  return (
    <>
      {children}
      {showSplash && (
        <View style={styles.splash}>
          <ActivityIndicator color={colors.primary} />
        </View>
      )}
    </>
  );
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
  splash: {
    // RN 0.85 removed StyleSheet.absoluteFillObject. absoluteFill replaces it and is
    // now a plain frozen object rather than a registered style id, so it spreads.
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
