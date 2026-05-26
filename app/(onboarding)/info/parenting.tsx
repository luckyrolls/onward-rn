import { useState } from 'react';
import { useRouter } from 'expo-router';
import OnboardingStep from '@/components/onboarding/OnboardingStep';
import OptionPicker from '@/components/onboarding/OptionPicker';
import { useSaveUserProfile } from '@/hooks/useSaveUserProfile';
import { PARENTING_STATUS_OPTIONS } from '@/constants/onboarding';

export default function ParentingScreen() {
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(null);
  const { mutate: saveProfile, isPending } = useSaveUserProfile();

  function handleNext() {
    if (!selected) return;
    saveProfile(
      { parentingStatus: selected },
      { onSuccess: () => router.push('/(onboarding)/info/children') }
    );
  }

  return (
    <OnboardingStep
      stepLabel="Step 4 of 6"
      heading="What's your parenting situation?"
      subheading="We'll use this to personalize your content."
      onNext={handleNext}
      nextDisabled={selected === null}
      loading={isPending}
    >
      <OptionPicker
        options={PARENTING_STATUS_OPTIONS}
        selected={selected}
        onSelect={setSelected}
      />
    </OnboardingStep>
  );
}
