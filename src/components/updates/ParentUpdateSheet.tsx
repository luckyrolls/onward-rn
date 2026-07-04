import { useEffect, useState } from 'react';
import {
  Modal, View, Text, TextInput, Pressable, ActivityIndicator,
  KeyboardAvoidingView, Platform, StyleSheet,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { Check, ChevronDown, AlertCircle } from 'lucide-react-native';
import { useUserId } from '@/hooks/useUserId';
import { useSubmitParentUpdate } from '@/hooks/useSubmitParentUpdate';
import type { Child } from '@/hooks/useUserChildren';
import DistressView from './DistressView';
import { colors, typography, spacing, radius } from '@/theme';

interface Props {
  visible: boolean;
  onClose: () => void;
  childOptions: Child[];
  initialChildId: string;
}

const ACK_AUTO_DISMISS_MS = 4000;

function childName(child: Child | undefined): string {
  return child?.nickname?.trim() || 'your little one';
}

export default function ParentUpdateSheet({ visible, onClose, childOptions, initialChildId }: Props) {
  const queryClient = useQueryClient();
  const { data: userId } = useUserId();
  const mutation = useSubmitParentUpdate();

  const [text, setText] = useState('');
  const [selectedChildId, setSelectedChildId] = useState(initialChildId);
  const [pickerOpen, setPickerOpen] = useState(false);

  const result = mutation.data ?? null;
  const isMultiChild = childOptions.length > 1;
  const selectedChild = childOptions.find(c => c.id === selectedChildId);

  // Re-default the child selection each time the sheet opens.
  useEffect(() => {
    if (visible) setSelectedChildId(initialChildId);
  }, [visible, initialChildId]);

  const handleClose = () => {
    if (mutation.isPending) return; // let an in-flight submit finish
    // If the update changed the plan, refresh Home so it reflects immediately.
    if (result?.mlpChanged) {
      queryClient.invalidateQueries({ queryKey: ['mlp', 'upcoming', userId] });
    }
    setText('');
    setPickerOpen(false);
    mutation.reset();
    onClose();
  };

  // Success with neither distress nor ack (e.g. relevant:false, no template):
  // nothing to show and no client-side copy allowed — just dismiss.
  useEffect(() => {
    if (result && !result.distressResponse && !result.ackMessage) handleClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  // Warm ack auto-dismisses after a beat.
  useEffect(() => {
    if (!result?.ackMessage) return;
    const t = setTimeout(handleClose, ACK_AUTO_DISMISS_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result?.ackMessage]);

  const handleSubmit = () => {
    const trimmed = text.trim();
    if (!trimmed || mutation.isPending) return;
    mutation.mutate({ rawText: trimmed, childId: selectedChildId });
  };

  // Distress leads — a full-screen calm care state, no bottom sheet, no backdrop.
  if (result?.distressResponse) {
    return (
      <Modal visible={visible} animationType="fade" statusBarTranslucent onRequestClose={handleClose}>
        <DistressView response={result.distressResponse} onClose={handleClose} />
      </Modal>
    );
  }

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={handleClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.avoider}
        >
          <View style={styles.sheet}>
            <View style={styles.grabber} />

            {result?.ackMessage ? (
              /* Warm confirmation */
              <Pressable style={styles.ackState} onPress={handleClose}>
                <View style={styles.ackCheck}>
                  <Check size={28} color={colors.ctaText} />
                </View>
                <Text style={styles.ackText}>{result.ackMessage}</Text>
                <Text style={styles.tapHint}>Tap to close</Text>
              </Pressable>
            ) : mutation.isError ? (
              /* Honest failure — input text is preserved underneath */
              <View style={styles.errorState}>
                <AlertCircle size={28} color={colors.error} />
                <Text style={styles.errorText}>Couldn't send — try again.</Text>
                <Pressable style={styles.primaryButton} onPress={() => mutation.reset()}>
                  <Text style={styles.primaryButtonText}>Try again</Text>
                </Pressable>
              </View>
            ) : (
              /* Input */
              <>
                {isMultiChild && (
                  <View style={styles.chipWrap}>
                    <Pressable
                      style={styles.chip}
                      onPress={() => setPickerOpen(o => !o)}
                    >
                      <Text style={styles.chipText}>{childName(selectedChild)}</Text>
                      <ChevronDown size={16} color={colors.textSecondary} />
                    </Pressable>
                    {pickerOpen && (
                      <View style={styles.picker}>
                        {childOptions.map(child => (
                          <Pressable
                            key={child.id}
                            style={styles.pickerRow}
                            onPress={() => {
                              setSelectedChildId(child.id);
                              setPickerOpen(false);
                            }}
                          >
                            <Text
                              style={[
                                styles.pickerText,
                                child.id === selectedChildId && styles.pickerTextSelected,
                              ]}
                            >
                              {childName(child)}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    )}
                  </View>
                )}

                <TextInput
                  style={styles.input}
                  value={text}
                  onChangeText={setText}
                  placeholder={`What's new with ${childName(selectedChild)}?`}
                  placeholderTextColor={colors.textDisabled}
                  multiline
                  autoFocus
                  editable={!mutation.isPending}
                  textAlignVertical="top"
                />

                <Pressable
                  style={[
                    styles.primaryButton,
                    (text.trim().length === 0 || mutation.isPending) && styles.primaryButtonDisabled,
                  ]}
                  onPress={handleSubmit}
                  disabled={text.trim().length === 0 || mutation.isPending}
                >
                  {mutation.isPending ? (
                    <ActivityIndicator color={colors.ctaText} />
                  ) : (
                    <Text style={styles.primaryButtonText}>Share</Text>
                  )}
                </Pressable>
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
    gap: spacing.lg,
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  chipWrap: {
    alignItems: 'flex-start',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  chipText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  picker: {
    marginTop: spacing.xs,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    overflow: 'hidden',
    alignSelf: 'flex-start',
    minWidth: 160,
  },
  pickerRow: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  pickerText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  pickerTextSelected: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  input: {
    minHeight: 120,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    ...typography.body,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  },
  primaryButton: {
    backgroundColor: colors.ctaBackground,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  primaryButtonDisabled: {
    opacity: 0.5,
  },
  primaryButtonText: {
    ...typography.button,
    color: colors.ctaText,
  },
  ackState: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xl,
  },
  ackCheck: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.ctaBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ackText: {
    ...typography.title,
    fontWeight: '400',
    color: colors.textPrimary,
    textAlign: 'center',
    lineHeight: 30,
  },
  tapHint: {
    ...typography.caption,
    color: colors.textDisabled,
  },
  errorState: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xl,
  },
  errorText: {
    ...typography.body,
    color: colors.textPrimary,
    textAlign: 'center',
  },
});
