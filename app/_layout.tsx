import { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Stack, useRouter, useSegments, useRootNavigationState } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
import { useUserProfile } from '@/hooks/useUserProfile';
import ErrorView from '@/components/ui/ErrorView';
import WaitingView from '@/components/ui/WaitingView';
import { colors, typography, spacing } from '@/theme';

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
  const { data: profile, isError: profileFailed, refetch: refetchProfile } = useUserProfile();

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

  // The profile read gave up (no connection, or no `user` row for this account). Without
  // this the splash below stayed up for good, with no words and no way out.
  const loadFailed = !!session && profile === undefined && profileFailed;

  useEffect(() => {
    // A session already names its user, so seed the id every other query keys on rather
    // than wait for useUserId's own network call (`auth.getUser()`). That call fails
    // before sign-in and its error would otherwise still be cached at the moment the
    // session arrives, holding the profile query back.
    const apply = (s: Session | null) => {
      if (s?.user.id) queryClient.setQueryData(['auth', 'userId'], s.user.id);
      setSession(s);
    };
    supabase.auth.getSession().then(({ data }) => apply(data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      apply(s);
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
  // mask the resolving window so no onboarding screen flashes through before we know
  // where to send the user. The mask always says something: a wait shows the waiting
  // words, and a failed profile read shows a message with a retry and a way to sign out.
  return (
    <>
      {children}
      {showSplash && (
        <View style={styles.splash}>
          {loadFailed ? (
            <>
              <ErrorView
                message="We couldn't load your account. Please check your connection and try again."
                onRetry={() => { void refetchProfile(); }}
              />
              <Pressable
                style={styles.signOut}
                onPress={() => { void supabase.auth.signOut(); }}
                accessibilityRole="button"
              >
                <Text style={styles.signOutText}>Sign out</Text>
              </Pressable>
            </>
          ) : (
            <WaitingView />
          )}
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
  },
  signOut: {
    alignSelf: 'center',
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.xxl,
  },
  signOutText: {
    ...typography.body,
    color: colors.textSecondary,
    textDecorationLine: 'underline',
  },
});
