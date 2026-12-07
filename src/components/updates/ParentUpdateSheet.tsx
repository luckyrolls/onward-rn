import { useEffect, useRef, useState } from 'react';
import {
  Modal, View, Text, TextInput, Pressable, ActivityIndicator,
  Keyboard, KeyboardAvoidingView, Platform, StyleSheet,
} from 'react-native';
import { Check, CircleAlert } from 'lucide-react-native';
import { useSubmitParentUpdate } from '@/hooks/useSubmitParentUpdate';
import Button from '@/components/ui/Button';
import DistressView from './DistressView';
import { colors, typography, spacing, radius } from '@/theme';

interface Props {
  visible: boolean;
  onClose: () => void;
}

/** The one line shown on the card and in the empty input. Exported so the two cannot drift. */
export const UPDATE_PROMPT = 'How are things going today?';

// When the wait has gone on long enough that "Sending…" alone starts to look stuck.
const SLOW_NOTICE_MS = 10_000;

const ERROR_MESSAGES = {
  unavailable: "Updates aren't available right now.",
  failed: "We couldn't send that. Please try again.",
} as const;

/**
 * The free-text update sheet: write → send → read what came back.
 *
 * Three things here are deliberate and easy to undo by accident:
 *
 *  - The typed text is cleared ONLY by a successful send. A failed send, a timeout, a
 *    tap on the backdrop or the Android back button all leave it in place, so nobody
 *    has to write it twice.
 *  - While a send is in flight the sheet cannot be closed. The wait can pass a minute
 *    (the backend waking up, then the AI call), and what comes back may be a message
 *    the person needs to see. Closing would throw it away.
 *  - Nothing here dismisses itself on a timer. Whatever is shown stays until "Done".
 */
export default function ParentUpdateSheet({ visible, onClose }: Props) {
  const mutation = useSubmitParentUpdate();

  const [text, setText] = useState('');
  const [slow, setSlow] = useState(false);
  // `mutation.isPending` only turns true on the next render, so two taps in one frame
  // would both get through it. The ref closes that gap.
  const sending = useRef(false);

  const result = mutation.data ?? null;
  const isPending = mutation.isPending;
  const canSend = text.trim().length > 0 && !isPending;

  useEffect(() => {
    if (!isPending) return;
    const timer = setTimeout(() => setSlow(true), SLOW_NOTICE_MS);
    return () => clearTimeout(timer);
  }, [isPending]);

  function handleClose() {
    if (isPending) return;
    mutation.reset();
    onClose();
  }

  function handleSend() {
    const trimmed = text.trim();
    if (!trimmed || sending.current) return;
    sending.current = true;
    setSlow(false);
    Keyboard.dismiss();
    mutation.mutate(
      { rawText: trimmed },
      {
        onSuccess: () => setText(''),
        onSettled: () => { sending.current = false; },
      }
    );
  }

  // Anything in responses[] gets the whole screen: those messages are shown in full and
  // may carry numbers to call. Rendered inside the same Modal rather than a second one,
  // so no presentation prop changes while it is on screen.
  if (result && result.responses.length > 0) {
    return (
      <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={handleClose}>
        <DistressView result={result} onClose={handleClose} />
      </Modal>
    );
  }

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={handleClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} accessible={false} />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.avoider}
        >
          <View style={styles.sheet}>
            <View style={styles.grabber} />

            {result ? (
              /* Saved. The acknowledgement is the backend's; the fallback covers an empty reply. */
              <>
                <View style={styles.savedMark}>
                  <Check size={28} color={colors.ctaText} />
                </View>
                <Text style={styles.savedText} accessibilityLiveRegion="polite">
                  {result.ackMessage ?? 'Thanks, your update is saved.'}
                </Text>
                <Button label="Done" onPress={handleClose} />
              </>
            ) : (
              <>
                <Text style={styles.title} accessibilityRole="header">Your update</Text>
                <Text style={styles.helper}>
                  Write as much or as little as you like. This goes to Onward, not to your care team.
                </Text>

                <TextInput
                  style={[styles.input, isPending && styles.inputSending]}
                  value={text}
                  onChangeText={setText}
                  placeholder={UPDATE_PROMPT}
                  placeholderTextColor={colors.textDisabled}
                  accessibilityLabel={UPDATE_PROMPT}
                  multiline
                  autoFocus
                  editable={!isPending}
                  textAlignVertical="top"
                />

                {isPending ? (
                  <View style={styles.status} accessibilityLiveRegion="polite">
                    <ActivityIndicator color={colors.primary} />
                    <View style={styles.statusText}>
                      <Text style={styles.statusLine}>Sending your update…</Text>
                      {slow && (
                        <Text style={styles.statusHint}>
                          Still working. This can take a minute or so. Please keep this open.
                        </Text>
                      )}
                    </View>
                  </View>
                ) : (
                  <>
                    {mutation.error && (
                      <View style={styles.error} accessibilityLiveRegion="assertive">
                        <CircleAlert size={22} color={colors.error} />
                        <Text style={styles.errorText}>{ERROR_MESSAGES[mutation.error.reason]}</Text>
                      </View>
                    )}
                    <Button label="Send" onPress={handleSend} disabled={!canSend} />
                  </>
                )}
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  avoider: {
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
    marginBottom: spacing.xs,
  },
  title: {
    ...typography.title,
    color: colors.textPrimary,
  },
  helper: {
    ...typography.body,
    color: colors.textSecondary,
  },
  input: {
    minHeight: 120,
    maxHeight: 220,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    padding: spacing.md,
    ...typography.body,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  },
  inputSending: {
    opacity: 0.6,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    minHeight: 48,
    paddingVertical: spacing.sm,
  },
  statusText: {
    flex: 1,
    gap: spacing.xs,
  },
  statusLine: {
    ...typography.body,
    color: colors.textPrimary,
  },
  statusHint: {
    ...typography.body,
    color: colors.textSecondary,
  },
  error: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  errorText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.textPrimary,
    flex: 1,
  },
  savedMark: {
    alignSelf: 'center',
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.ctaBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
  },
  savedText: {
    ...typography.title,
    fontWeight: '400',
    color: colors.textPrimary,
    textAlign: 'center',
    lineHeight: 30,
    marginBottom: spacing.sm,
  },
});
