import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X, Plus } from 'lucide-react-native';
import { useUserChildren } from '@/hooks/useUserChildren';
import { useAddChild } from '@/hooks/useAddChild';
import { useRemoveChild } from '@/hooks/useRemoveChild';
import OptionPicker from '@/components/onboarding/OptionPicker';
import { CHILD_GENDER_OPTIONS, MONTHS } from '@/constants/onboarding';
import { colors, typography, spacing, radius } from '@/theme';

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 4 }, (_, i) => String(CURRENT_YEAR - i));

type AddStep = 'nickname' | 'birth' | 'gender';

interface DraftChild {
  nickname: string;
  birthMonth: number | null;
  birthYear: number | null;
  gender: string | null;
}

const EMPTY_DRAFT: DraftChild = { nickname: '', birthMonth: null, birthYear: null, gender: null };

export default function ChildrenScreen() {
  const router = useRouter();
  const { data: children = [], isLoading: loadingChildren } = useUserChildren();
  const { mutate: addChild, isPending: addPending } = useAddChild();
  const { mutate: removeChild } = useRemoveChild();

  const [showForm, setShowForm] = useState(false);
  const [addStep, setAddStep] = useState<AddStep>('nickname');
  const [draft, setDraft] = useState<DraftChild>(EMPTY_DRAFT);
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<string | null>(null);

  function openForm() {
    setDraft(EMPTY_DRAFT);
    setSelectedMonth(null);
    setSelectedYear(null);
    setAddStep('nickname');
    setShowForm(true);
  }

  function handleNicknameNext() {
    if (!draft.nickname.trim()) return;
    setAddStep('birth');
  }

  function handleBirthNext() {
    if (!selectedMonth || !selectedYear) return;
    const monthIndex = MONTHS.indexOf(selectedMonth as typeof MONTHS[number]) + 1;
    setDraft(d => ({ ...d, birthMonth: monthIndex, birthYear: Number(selectedYear) }));
    setAddStep('gender');
  }

  function handleGenderNext() {
    if (!draft.gender || draft.birthMonth === null || draft.birthYear === null) return;
    addChild(
      {
        nickname: draft.nickname.trim(),
        birthMonth: draft.birthMonth,
        birthYear: draft.birthYear,
        gender: draft.gender,
      },
      {
        onSuccess: () => {
          setShowForm(false);
          setDraft(EMPTY_DRAFT);
        },
      }
    );
  }

  function handleContinue() {
    router.push('/(onboarding)/paywall');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Step 4 of 5</Text>
          <Text style={styles.heading}>Tell us about your child</Text>
          <Text style={styles.subheading}>
            Add all the children you're raising. You can add more later.
          </Text>
        </View>

        {/* Existing children */}
        {loadingChildren ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <View style={styles.childList}>
            {children.map(child => (
              <View key={child.id} style={styles.childRow}>
                <View style={styles.childInfo}>
                  <Text style={styles.childName}>{child.nickname ?? 'Child'}</Text>
                  <Text style={styles.childMeta}>
                    {child.gender ?? ''}
                    {child.birthMonth !== null && child.birthYear !== null
                      ? ` · ${MONTHS[child.birthMonth - 1]} ${child.birthYear}`
                      : ''}
                  </Text>
                </View>
                <Pressable
                  hitSlop={12}
                  onPress={() => removeChild(child.id)}
                  style={styles.removeBtn}
                >
                  <X size={18} color={colors.textSecondary} />
                </Pressable>
              </View>
            ))}
          </View>
        )}

        {/* Add child form */}
        {showForm ? (
          <View style={styles.form}>
            {addStep === 'nickname' && (
              <>
                <Text style={styles.formLabel}>Child's nickname</Text>
                <TextInput
                  style={styles.input}
                  value={draft.nickname}
                  onChangeText={v => setDraft(d => ({ ...d, nickname: v }))}
                  placeholder="e.g. Mia"
                  placeholderTextColor={colors.textDisabled}
                  autoCapitalize="words"
                  autoFocus
                />
                <Pressable
                  style={[styles.formButton, !draft.nickname.trim() && styles.buttonDisabled]}
                  onPress={handleNicknameNext}
                  disabled={!draft.nickname.trim()}
                >
                  <Text style={styles.formButtonText}>Next</Text>
                </Pressable>
              </>
            )}

            {addStep === 'birth' && (
              <>
                <Text style={styles.formLabel}>Birth month</Text>
                <OptionPicker options={MONTHS} selected={selectedMonth} onSelect={setSelectedMonth} />
                <Text style={[styles.formLabel, { marginTop: spacing.md }]}>Birth year</Text>
                <OptionPicker options={YEARS} selected={selectedYear} onSelect={setSelectedYear} />
                <Pressable
                  style={[styles.formButton, (!selectedMonth || !selectedYear) && styles.buttonDisabled]}
                  onPress={handleBirthNext}
                  disabled={!selectedMonth || !selectedYear}
                >
                  <Text style={styles.formButtonText}>Next</Text>
                </Pressable>
              </>
            )}

            {addStep === 'gender' && (
              <>
                <Text style={styles.formLabel}>Gender</Text>
                <OptionPicker
                  options={CHILD_GENDER_OPTIONS}
                  selected={draft.gender}
                  onSelect={v => setDraft(d => ({ ...d, gender: v }))}
                />
                <Pressable
                  style={[styles.formButton, (!draft.gender || addPending) && styles.buttonDisabled]}
                  onPress={handleGenderNext}
                  disabled={!draft.gender || addPending}
                >
                  {addPending ? (
                    <ActivityIndicator color={colors.ctaText} />
                  ) : (
                    <Text style={styles.formButtonText}>Add child</Text>
                  )}
                </Pressable>
              </>
            )}

            <Pressable onPress={() => setShowForm(false)} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable style={styles.addButton} onPress={openForm}>
            <Plus size={18} color={colors.primary} />
            <Text style={styles.addButtonText}>Add a child</Text>
          </Pressable>
        )}

        {!showForm && (
          <Pressable
            style={[styles.continueButton, children.length === 0 && styles.buttonDisabled]}
            onPress={handleContinue}
            disabled={children.length === 0}
          >
            <Text style={styles.continueButtonText}>Continue</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xxl,
    gap: spacing.xl,
    flexGrow: 1,
  },
  header: {
    gap: spacing.sm,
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
  subheading: {
    ...typography.body,
    color: colors.textSecondary,
  },
  childList: {
    gap: spacing.sm,
  },
  childRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  childInfo: {
    flex: 1,
    gap: 2,
  },
  childName: {
    ...typography.heading,
    color: colors.textPrimary,
  },
  childMeta: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  removeBtn: {
    padding: spacing.xs,
  },
  form: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  formLabel: {
    ...typography.heading,
    color: colors.textPrimary,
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
  formButton: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  formButtonText: {
    ...typography.button,
    color: colors.textOnDark,
  },
  cancelBtn: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  cancelText: {
    ...typography.caption,
    color: colors.textSecondary,
    textDecorationLine: 'underline',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: 'dashed',
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  addButtonText: {
    ...typography.body,
    color: colors.primary,
    fontWeight: '600',
  },
  continueButton: {
    backgroundColor: colors.ctaBackground,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  continueButtonText: {
    ...typography.button,
    color: colors.ctaText,
  },
  buttonDisabled: { opacity: 0.5 },
});
