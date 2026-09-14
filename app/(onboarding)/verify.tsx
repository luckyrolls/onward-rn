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

// Postgres unique_violation, raised on the `user` insert when the email already belongs to
// another profile (backend migration 079).
const UNIQUE_VIOLATION = '23505';
const USER_EMAIL_CONSTRAINT = 'user_email_key';

// Match the constraint as well as the code, so only the email case gets the "account exists"
// message. Any other unique violation on this insert keeps the generic handling rather than
// telling a new user their account already exists.
function isDuplicateEmail(err: { code?: string; message?: string; details?: string }): boolean {
  if (err.code !== UNIQUE_VIOLATION) return false;
  return `${err.message ?? ''} ${err.details ?? ''}`.includes(USER_EMAIL_CONSTRAINT);
}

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

    // Only create a user row if one doesn't already exist for THIS auth user (same user
    // re-verifying). The old upsert({ onConflict: 'id' }) silently inserted duplicates because
    // id had no unique constraint — this explicit check-then-insert replaces it.
    const verifiedEmail = data.session?.user.email ?? email;

    const { data: existingById } = await (supabase
      .from('user')
      .select('id')
      .eq('id', userId)
      .maybeSingle() as any);

    if (!existingById) {
      // No client-side email pre-check: RLS (backend migration 078) hides other users' rows, so
      // looking one up by email always comes back empty. The duplicate-account guard lives in the
      // database instead — UNIQUE (email) as `user_email_key` (migration 079) — and surfaces here
      // as a 23505 on the insert.
      const { error: insertError } = await (supabase
        .from('user')
        .insert({
          id: userId,
          email: verifiedEmail,
          daily_reminder_time: '09:00',
          onboarding_complete: false,
        } as any) as any);

      if (insertError) {
        if (isDuplicateEmail(insertError)) {
          // A second auth account for an email that already owns a profile. Same Sentry event
          // as the old pre-check, so this stays one issue across the change.
          logger.captureException(
            new Error('Duplicate auth account detected'),
            {
              userId,
              email: verifiedEmail,
              context: 'onboarding-insert',
              constraint: USER_EMAIL_CONSTRAINT,
              details: insertError.details ?? null,
            }
          );
          // Sign the new, profile-less session out. Left signed in, AuthGuard finds no own `user`
          // row, holds its splash over this screen and the message is never seen. The userId
          // cache warmed above must go with it.
          await supabase.auth.signOut();
          queryClient.removeQueries({ queryKey: ['auth', 'userId'] });
          setLoading(false);
          setCode('');
          setStep('email');
          setError('An account with this email already exists — sign in with it.');
          return;
        }

        logger.captureException(insertError, { userId, context: 'onboarding-insert' });
        setLoading(false);
        setError('Failed to create your account. Please try again.');
        return;
      }

      const { error: configError } = await supabase
        .from('user_configurations')
        .insert({
          user_id: userId,
          mlp_limit: 20,
          daily_limit: 20,
          moosi_to_add: 0,
          monthly_fee: 0,
          yearly_fee: 0,
          free_trial_days: 30,
        });

      if (configError) {
        logger.captureException(configError, { userId, context: 'onboarding-config-insert' });
      }
    }

    setLoading(false);
    logger.debug('[verify] attempting router.replace to info/name');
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
