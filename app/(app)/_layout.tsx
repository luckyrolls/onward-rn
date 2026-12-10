import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { useMlpForegroundRecompute } from '@/hooks/useMlpForegroundRecompute';
import WaitingView from '@/components/ui/WaitingView';

export default function AppLayout() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  // Recompute the MLP on cold start / foreground when the snapshot may be stale
  // (no-ops until userId resolves). Called before the early returns below to keep
  // hook order stable.
  useMlpForegroundRecompute();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);

  // Still reading the session, or signed out and about to be sent to onboarding by the
  // root guard. Either way show the waiting words: this used to be a bare spinner on no
  // background, then nothing at all.
  if (!session) return <WaitingView />;

  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="settings" options={{ presentation: 'modal', headerShown: false }} />
      <Stack.Screen name="lesson/[id]" options={{ headerShown: false }} />
      <Stack.Screen name="quiz/[lessonId]" options={{ headerShown: false }} />
      <Stack.Screen name="questionnaire/[id]" options={{ headerShown: false }} />
      <Stack.Screen name="games/sudoku" options={{ headerShown: false }} />
      <Stack.Screen name="games/word" options={{ headerShown: false }} />
      <Stack.Screen name="games/mosaic" options={{ headerShown: false }} />
      <Stack.Screen name="moment/[activity]" options={{ headerShown: false }} />
    </Stack>
  );
}
