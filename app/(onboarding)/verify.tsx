import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius } from '@/theme';
import { logger } from '@/lib/logger';

export default function VerifyScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSendCode() {
    setLoading(true);
    setError(null);
    const { error: otpError } = await supabase.auth.signInWithOtp({ email });
    setLoading(false);
    if (otpError) {
      setError(otpError.message);
    } else {
      setStep('code');
    }
  }

  async function handleVerify() {
    setLoading(true);
    setError(null);

    const { data, error: verifyError } = await supabase.auth.verifyOtp({
      email,
      token: code,
      type: 'email',
    });

    if (verifyError) {
      setLoading(false);
      setError(verifyError.message);
      return;
    }

    const userId = data.session?.user.id;
    if (!userId) {
      setLoading(false);
      setError('Authentication error. Please try again.');
      return;
    }

    // Warm the userId cache so info-screen mutations get the real userId immediately
    queryClient.setQueryData(['auth', 'userId'], userId);

    // Ensure a user row exists — new signups need one created; existing users keep theirs.
    // onboarding_complete defaults to false so returning users who never finished are caught.
    const { error: upsertError } = await (supabase
      .from('user')
      .upsert(
        {
          id: userId,
          daily_reminder_time: '09:00',
          onboarding_complete: false,
        } as any,
        { onConflict: 'id', ignoreDuplicates: true }
      ) as any);

    if (upsertError) {
      // Non-fatal — log and continue; the user row may already exist
      logger.captureException(upsertError, { userId, context: 'onboarding-upsert' });
    }

    setLoading(false);
    router.replace('/(onboarding)/info/name' as any);
  }

  async function handleResend() {
    setLoading(true);
    setError(null);
    const { error: otpError } = await supabase.auth.signInWithOtp({ email });
    setLoading(false);
    if (otpError) setError(otpError.message);
  }

  if (step === 'code') {
    return (
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.content}>
          <Text style={styles.heading}>Check your email</Text>
          <Text style={styles.body}>
            We sent a 6-digit code to{'\n'}
            <Text style={styles.highlight}>{email}</Text>
          </Text>
          <TextInput
            style={styles.input}
            value={code}
            onChangeText={setCode}
            placeholder="000000"
            placeholderTextColor={colors.textDisabled}
            keyboardType="number-pad"
            maxLength={6}
            textContentType="oneTimeCode"
            autoFocus
            editable={!loading}
          />
          {error !== null && <Text style={styles.error}>{error}</Text>}
          <Pressable
            style={[styles.button, (loading || code.length < 6) && styles.buttonDisabled]}
            onPress={handleVerify}
            disabled={loading || code.length < 6}
          >
            {loading ? (
              <ActivityIndicator color={colors.ctaText} />
            ) : (
              <Text style={styles.buttonText}>Verify</Text>
            )}
          </Pressable>
          <View style={styles.row}>
            <Pressable onPress={() => { setStep('email'); setCode(''); setError(null); }} disabled={loading}>
              <Text style={styles.link}>Use a different email</Text>
            </Pressable>
            <Pressable onPress={handleResend} disabled={loading}>
              <Text style={styles.link}>Resend code</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.content}>
        <Text style={styles.eyebrow}>Step 1 of 2</Text>
        <Text style={styles.heading}>Create your account</Text>
        <Text style={styles.body}>
          Enter your email and we'll send you a sign-in code. No password needed.
        </Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          placeholderTextColor={colors.textDisabled}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          editable={!loading}
        />
        {error !== null && <Text style={styles.error}>{error}</Text>}
        <Pressable
          style={[styles.button, (loading || !email.includes('@')) && styles.buttonDisabled]}
          onPress={handleSendCode}
          disabled={loading || !email.includes('@')}
        >
          {loading ? (
            <ActivityIndicator color={colors.ctaText} />
          ) : (
            <Text style={styles.buttonText}>Send code</Text>
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: spacing.xl,
    gap: spacing.lg,
  },
  eyebrow: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  heading: {
    ...typography.title,
    color: colors.textPrimary,
  },
  body: {
    ...typography.body,
    color: colors.textSecondary,
  },
  highlight: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    ...typography.body,
    color: colors.textPrimary,
  },
  error: {
    ...typography.caption,
    color: colors.error,
  },
  button: {
    backgroundColor: colors.ctaBackground,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: {
    ...typography.button,
    color: colors.ctaText,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  link: {
    ...typography.caption,
    color: colors.textSecondary,
    textDecorationLine: 'underline',
  },
});
