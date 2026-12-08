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
import WaitingView from '@/components/ui/WaitingView';
import { colors, typography, spacing, radius } from '@/theme';
import { logger } from '@/lib/logger';

// Postgres unique_violation. Our `user` insert can hit it two ways, and they mean opposite
// things:
//
//   user_pkey      — our own row already exists, because create_new_user()
//                    (new_user_trigger on auth.users) made it at sign-up. This is the
//                    NORMAL path: our insert is only a fallback for when that trigger did
//                    not run. Not an error.
//   user_email_key — this email already belongs to a DIFFERENT auth account
//                    (migration 079). A real duplicate.
//
// We tell them apart by re-reading our own row rather than by matching the constraint name
// in the message, because Postgres reports whichever constraint it happened to hit first and
// a trigger-created row collides on both at once. RLS only ever shows us our own row
// (migration 078), so seeing one proves it is ours.
//
// A third case cannot reach here: inserting a row for someone else's id fails the RLS
// policy's `id = auth.uid()` check with 42501, not 23505 (migration 112).
const UNIQUE_VIOLATION = '23505';

export default function VerifyScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [loading, setLoading] = useState(false);
  // True only while the code is being checked and the account row made sure of. Sending
  // or re-sending the code keeps the form and its button spinner.
  const [verifying, setVerifying] = useState(false);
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
    setVerifying(true);
    try {
      await verifyCode();
    } catch (err) {
      // A thrown network failure (rather than a returned error) used to leave the button
      // spinning for good.
      logger.captureException(err, { context: 'verify-code' });
      setLoading(false);
      setError("We couldn't check that code. Please check your connection and try again.");
    } finally {
      setVerifying(false);
    }
  }

  async function verifyCode() {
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
      // looking one up by email always comes back empty. The duplicate-account guard lives in
      // the database instead and surfaces as a 23505 here — see the note on UNIQUE_VIOLATION
      // above for the two constraints that produce it and why only one is a real duplicate.
      const { error: insertError } = await (supabase
        .from('user')
        .insert({
          id: userId,
          email: verifiedEmail,
          daily_reminder_time: '09:00',
          onboarding_complete: false,
        } as any) as any);

      if (insertError) {
        if (insertError.code === UNIQUE_VIOLATION) {
          // Which of the two cases? Re-read our own row; RLS shows us nothing else.
          const { data: ownRow } = await (supabase
            .from('user')
            .select('id')
            .eq('id', userId)
            .maybeSingle() as any);

          if (!ownRow) {
            // user_email_key — a different auth account already owns this email.
            logger.captureException(
              new Error('Duplicate auth account detected'),
              {
                userId,
                email: verifiedEmail,
                context: 'onboarding-insert',
                constraint: 'user_email_key',
                details: insertError.details ?? null,
              }
            );
            // Sign the new, profile-less session out. Left signed in, AuthGuard finds no own
            // `user` row, holds its splash over this screen and the message is never seen.
            // The userId cache warmed above must go with it.
            await supabase.auth.signOut();
            queryClient.removeQueries({ queryKey: ['auth', 'userId'] });
            setLoading(false);
            setCode('');
            setStep('email');
            setError('An account with this email already exists — sign in with it.');
            return;
          }
          // user_pkey — create_new_user() already made our row. Nothing to do, nothing to
          // report: this is the expected path whenever the sign-up trigger runs, and
          // treating it as a duplicate account was wrong (F45).
        } else {
          logger.captureException(insertError, { userId, context: 'onboarding-insert' });
          setLoading(false);
          setError('Failed to create your account. Please try again.');
          return;
        }
      }

      // No user_configurations insert (F36): create_new_user() writes that row alongside
      // `user` at sign-up, so this client insert always lost the primary-key race and its
      // error was only logged. The MLP view still depends on the row existing — it just
      // isn't ours to create.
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

  // From the tap on Verify until the root guard takes over: the waiting words, full
  // screen. A failure drops back to the form below with its message and the code intact.
  if (verifying) {
    return <WaitingView />;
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
        <Text style={styles.eyebrow}>Step 1 of 3</Text>
        <Text style={styles.heading}>Enter your email</Text>
        <Text style={styles.body}>
          {"Enter your email and we'll send you a sign-in code. No password needed."}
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
