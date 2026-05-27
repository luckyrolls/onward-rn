import { useState } from 'react';
import {
  View, Text, TextInput, Pressable,
  ActivityIndicator, ScrollView, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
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
  const { data: children = [], isLoading } = useUserChildren();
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

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Text style={styles.title}>Children</Text>
        <Pressable hitSlop={8} onPress={() => router.back()}>
          <Text style={styles.closeText}>Done</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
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
                <Pressable hitSlop={12} onPress={() => removeChild(child.id)} style={styles.removeBtn}>
                  <X size={18} color={colors.textSecondary} />
                </Pressable>
              </View>
            ))}
          </View>
        )}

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
                  {addPending
                    ? <ActivityIndicator color={colors.ctaText} />
                    : <Text style={styles.formButtonText}>Add child</Text>
                  }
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
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { ...typography.title, color: colors.textPrimary },
  closeText: { ...typography.body, color: colors.primary },
  scroll: {
    padding: spacing.xl,
    gap: spacing.lg,
    flexGrow: 1,
  },
  childList: { gap: spacing.sm },
  childRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  childInfo: { flex: 1, gap: 2 },
  childName: { ...typography.heading, color: colors.textPrimary },
  childMeta: { ...typography.caption, color: colors.textSecondary },
  removeBtn: { padding: spacing.xs },
  form: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  formLabel: { ...typography.heading, color: colors.textPrimary },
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
  formButtonText: { ...typography.button, color: colors.textOnDark },
  cancelBtn: { alignItems: 'center', paddingVertical: spacing.sm },
  cancelText: { ...typography.caption, color: colors.textSecondary, textDecorationLine: 'underline' },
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
  addButtonText: { ...typography.body, color: colors.primary, fontWeight: '600' },
  buttonDisabled: { opacity: 0.5 },
});
