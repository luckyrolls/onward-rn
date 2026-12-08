import { useState } from 'react';
import {
  View, Text, TextInput, Pressable, Platform,
  ActivityIndicator, ScrollView, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import { useUserProfile, type UserProfile } from '@/hooks/useUserProfile';
import { useSaveUserProfile } from '@/hooks/useSaveUserProfile';
import { colors, typography, spacing, radius } from '@/theme';

const GENDER_OPTIONS = ['Male', 'Female', 'Non-binary', 'Prefer not to say'] as const;

// Many people using Onward are over 60, and some are well over 80. The picker goes back
// to 1920 and opens at 1960 so nobody has to spin through decades to reach their year.
const EARLIEST_BIRTH_DATE = new Date(1920, 0, 1);
const DEFAULT_PICKER_DATE = new Date(1960, 0, 1);

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIsoDate(iso: string | null): Date | null {
  if (!iso) return null;
  const d = new Date(iso);
  return isNaN(d.getTime()) ? null : d;
}

export default function ProfileScreen() {
  const { data: profile, isLoading } = useUserProfile();

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ActivityIndicator color={colors.primary} style={styles.loading} />
      </SafeAreaView>
    );
  }

  // The form copies the profile into its own state once, when it mounts. The key makes
  // that happen again if the profile only arrives after the first render; a background
  // refetch of the same profile keeps the key, so it never overwrites what is being typed.
  return <ProfileForm key={profile?.id ?? 'no-profile'} profile={profile ?? null} />;
}

function ProfileForm({ profile }: { profile: UserProfile | null }) {
  const router = useRouter();
  const { mutate: saveProfile, isPending, error } = useSaveUserProfile();

  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [lastName, setLastName] = useState(profile?.lastName ?? '');
  const [gender, setGender] = useState<string | null>(profile?.gender ?? null);
  const [birthDate, setBirthDate] = useState<Date | null>(parseIsoDate(profile?.birthDate ?? null));
  const [showPicker, setShowPicker] = useState(false);

  function handleDateChange(_: DateTimePickerEvent, date?: Date) {
    if (Platform.OS === 'android') setShowPicker(false);
    if (date) setBirthDate(date);
  }

  function handleSave() {
    saveProfile(
      {
        displayName: displayName.trim(),
        ...(lastName.trim() && { lastName: lastName.trim() }),
        ...(gender && { gender }),
        ...(birthDate && { birthDate: toIsoDate(birthDate) }),
      },
      { onSuccess: () => router.back() }
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Text style={styles.title}>Edit profile</Text>
        <Pressable hitSlop={8} onPress={() => router.back()}>
          <Text style={styles.closeText}>Back</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Email — read-only */}
        {profile?.email !== null && (
          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <View style={styles.readOnly}>
              <Text style={styles.readOnlyText}>{profile?.email}</Text>
            </View>
          </View>
        )}

        {/* Display name */}
        <View style={styles.field}>
          <Text style={styles.label}>Display name</Text>
          <TextInput
            style={styles.input}
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="What should we call you?"
            placeholderTextColor={colors.textDisabled}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="next"
          />
          <Text style={styles.hint}>This is how the app will address you.</Text>
        </View>

        {/* Name */}
        <View style={styles.field}>
          <Text style={styles.label}>Name <Text style={styles.optional}>(optional)</Text></Text>
          <TextInput
            style={styles.input}
            value={lastName}
            onChangeText={setLastName}
            placeholder="Your name"
            placeholderTextColor={colors.textDisabled}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="next"
          />
        </View>

        {/* Birthday */}
        <View style={styles.field}>
          <Text style={styles.label}>Birthday <Text style={styles.optional}>(optional)</Text></Text>
          <Pressable
            style={[styles.input, styles.dateRow]}
            onPress={() => setShowPicker(v => !v)}
          >
            <Text style={birthDate ? styles.dateText : styles.datePlaceholder}>
              {birthDate ? formatDate(birthDate) : 'Select your birthday'}
            </Text>
          </Pressable>

          {showPicker && Platform.OS === 'ios' && (
            <View>
              <Pressable onPress={() => setShowPicker(false)} style={styles.doneRow}>
                <Text style={styles.doneText}>Done</Text>
              </Pressable>
              <DateTimePicker
                value={birthDate ?? DEFAULT_PICKER_DATE}
                mode="date"
                display="spinner"
                maximumDate={new Date()}
                minimumDate={EARLIEST_BIRTH_DATE}
                onChange={handleDateChange}
              />
            </View>
          )}

          {showPicker && Platform.OS === 'android' && (
            <DateTimePicker
              value={birthDate ?? DEFAULT_PICKER_DATE}
              mode="date"
              display="default"
              maximumDate={new Date()}
              minimumDate={EARLIEST_BIRTH_DATE}
              onChange={handleDateChange}
            />
          )}
        </View>

        {/* Gender */}
        <View style={styles.field}>
          <Text style={styles.label}>Gender <Text style={styles.optional}>(optional)</Text></Text>
          <View style={styles.genderGrid}>
            {GENDER_OPTIONS.map(opt => {
              const selected = opt === gender;
              return (
                <Pressable
                  key={opt}
                  style={[styles.genderOption, selected && styles.genderOptionSelected]}
                  onPress={() => setGender(selected ? null : opt)}
                >
                  <Text style={[styles.genderText, selected && styles.genderTextSelected]}>
                    {opt}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {error !== null && (
          <Text style={styles.errorText}>Failed to save. Please try again.</Text>
        )}

        <Pressable
          style={[styles.saveButton, (isPending || displayName.trim().length === 0) && styles.buttonDisabled]}
          onPress={handleSave}
          disabled={isPending || displayName.trim().length === 0}
        >
          {isPending
            ? <ActivityIndicator color={colors.ctaText} />
            : <Text style={styles.saveText}>Save changes</Text>
          }
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loading: { flex: 1 },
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
  },
  field: { gap: spacing.xs },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  optional: {
    textTransform: 'none',
    letterSpacing: 0,
    fontWeight: '400',
  },
  hint: { ...typography.caption, color: colors.textSecondary },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    ...typography.body,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  },
  readOnly: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.background,
  },
  readOnlyText: { ...typography.body, color: colors.textDisabled },
  dateRow: { justifyContent: 'center' },
  dateText: { ...typography.body, color: colors.textPrimary },
  datePlaceholder: { ...typography.body, color: colors.textDisabled },
  doneRow: { alignItems: 'flex-end', paddingVertical: spacing.xs, paddingHorizontal: spacing.sm },
  doneText: { ...typography.body, color: colors.primary, fontWeight: '600' },
  genderGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  genderOption: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
  },
  genderOptionSelected: { borderColor: colors.secondary, backgroundColor: colors.accentBackground },
  genderText: { ...typography.body, color: colors.textSecondary },
  genderTextSelected: { color: colors.textPrimary, fontWeight: '600' },
  errorText: { ...typography.caption, color: colors.error, textAlign: 'center' },
  successText: { ...typography.caption, color: colors.accent, textAlign: 'center' },
  saveButton: {
    backgroundColor: colors.ctaBackground,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.5 },
  saveText: { ...typography.button, color: colors.ctaText },
});
