import { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { useMlpForegroundRecompute } from '@/hooks/useMlpForegroundRecompute';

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

  if (session === undefined) {
    return <View style={styles.loading}><ActivityIndicator /></View>;
  }
  if (!session) return null;

  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="settings" options={{ presentation: 'modal', headerShown: false }} />
      <Stack.Screen name="lesson/[id]" options={{ headerShown: false }} />
      <Stack.Screen name="quiz/[lessonId]" options={{ headerShown: false }} />
      <Stack.Screen name="questionnaire/[id]" options={{ headerShown: false }} />
      <Stack.Screen name="games/sudoku" options={{ headerShown: false }} />
      <Stack.Screen name="games/word" options={{ headerShown: false }} />
      <Stack.Screen name="moment/[activity]" options={{ headerShown: false }} />
    </Stack>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
