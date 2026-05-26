import { useState } from 'react';
import { TextInput, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import OnboardingStep from '@/components/onboarding/OnboardingStep';
import { useSaveUserProfile } from '@/hooks/useSaveUserProfile';
import { colors, typography, spacing, radius } from '@/theme';

export default function NameScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const { mutate: saveProfile, isPending } = useSaveUserProfile();

  function handleNext() {
    saveProfile(
      { displayName: name.trim() },
      { onSuccess: () => router.push('/(onboarding)/info/financial') }
    );
  }

  return (
    <OnboardingStep
      stepLabel="Step 2 of 6"
      heading="What should we call you?"
      subheading="This is how your name will appear in the app."
      onNext={handleNext}
      nextDisabled={name.trim().length === 0}
      loading={isPending}
    >
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="Your first name"
        placeholderTextColor={colors.textDisabled}
        autoCapitalize="words"
        autoCorrect={false}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={handleNext}
      />
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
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
});
