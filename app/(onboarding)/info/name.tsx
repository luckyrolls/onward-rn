import { useState, useEffect } from 'react';
import { View, Text, TextInput, Pressable, Platform, StyleSheet } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import OnboardingStep from '@/components/onboarding/OnboardingStep';
import { useSaveUserProfile } from '@/hooks/useSaveUserProfile';
import { supabase } from '@/lib/supabase';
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

export default function ProfileScreen() {
  const router = useRouter();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState<string | null>(null);
  const [birthDate, setBirthDate] = useState<Date | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const { mutate: saveProfile, isPending } = useSaveUserProfile();
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setEmail(data.session?.user.email ?? null);
    });
  }, []);

  function handleDateChange(_: DateTimePickerEvent, date?: Date) {
    if (Platform.OS === 'android') setShowPicker(false);
    if (date) setBirthDate(date);
  }

  function handleNext() {
    setSaveFailed(false);
    saveProfile(
      {
        displayName: firstName.trim(),
        ...(lastName.trim() && { lastName: lastName.trim() }),
        ...(gender && { gender }),
        ...(birthDate && { birthDate: toIsoDate(birthDate) }),
      },
      {
        onSuccess: () => router.push('/(onboarding)/info/demographics'),
        // The hook has already logged it. Without this the Continue button simply did
        // nothing; it stays enabled, so tapping it again is the retry.
        onError: () => setSaveFailed(true),
      }
    );
  }

  return (
    <OnboardingStep
      stepLabel="Step 2 of 3"
      heading="Tell us about yourself"
      subheading="Your profile helps us personalize your experience."
      onNext={handleNext}
      nextDisabled={firstName.trim().length === 0}
      loading={isPending}
    >
      {/* Display name */}
      <View style={styles.field}>
        <Text style={styles.label}>Display name</Text>
        <TextInput
          style={styles.input}
          value={firstName}
          onChangeText={setFirstName}
          placeholder="What should we call you?"
          placeholderTextColor={colors.textDisabled}
          autoCapitalize="words"
          autoCorrect={false}
          autoFocus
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

      {/* Email — read-only */}
      {email !== null && (
        <View style={styles.field}>
          <Text style={styles.label}>Email</Text>
          <View style={styles.readOnly}>
            <Text style={styles.readOnlyText}>{email}</Text>
          </View>
        </View>
      )}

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

      {saveFailed && (
        <Text style={styles.saveError}>
          {"Error: we couldn't save that. Please check your connection and try again."}
        </Text>
      )}
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.xs,
  },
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
  hint: {
    ...typography.caption,
    color: colors.textSecondary,
  },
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
  readOnlyText: {
    ...typography.body,
    color: colors.textDisabled,
  },
  dateRow: {
    justifyContent: 'center',
  },
  dateText: {
    ...typography.body,
    color: colors.textPrimary,
  },
  datePlaceholder: {
    ...typography.body,
    color: colors.textDisabled,
  },
  doneRow: {
    alignItems: 'flex-end',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  doneText: {
    ...typography.body,
    color: colors.primary,
    fontWeight: '600',
  },
  genderGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  genderOption: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
  },
  genderOptionSelected: {
    borderColor: colors.secondary,
    backgroundColor: colors.accentBackground,
  },
  genderText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  genderTextSelected: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  saveError: {
    ...typography.body,
    color: colors.error,
    fontWeight: '600',
  },
});
