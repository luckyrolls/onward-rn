import { useState } from 'react';
import { useRouter } from 'expo-router';
import OnboardingStep from '@/components/onboarding/OnboardingStep';
import OptionPicker from '@/components/onboarding/OptionPicker';
import { useSaveUserProfile } from '@/hooks/useSaveUserProfile';
import { FINANCIAL_STATUS_OPTIONS } from '@/constants/onboarding';

export default function FinancialScreen() {
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(null);
  const { mutate: saveProfile, isPending } = useSaveUserProfile();

  function handleNext() {
    if (!selected) return;
    saveProfile(
      { financials: selected },
      { onSuccess: () => router.push('/(onboarding)/info/parenting') }
    );
  }

  return (
    <OnboardingStep
      stepLabel="Step 3 of 6"
      heading="How are you doing financially?"
      subheading="This helps us tailor content that's relevant to your situation."
      onNext={handleNext}
      nextDisabled={selected === null}
      loading={isPending}
    >
      <OptionPicker
        options={FINANCIAL_STATUS_OPTIONS}
        selected={selected}
        onSelect={setSelected}
      />
    </OnboardingStep>
  );
}
