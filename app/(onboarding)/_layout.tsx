import { Stack } from 'expo-router';

export default function OnboardingLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="problem" />
      <Stack.Screen name="solution" />
      <Stack.Screen name="verify" />
      <Stack.Screen name="info/name" />
      <Stack.Screen name="info/financial" />
      <Stack.Screen name="info/parenting" />
      <Stack.Screen name="info/children" />
      <Stack.Screen name="paywall" />
    </Stack>
  );
}
