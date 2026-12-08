import { Tabs } from 'expo-router';
import { Flower2, Home, Puzzle, Trophy } from 'lucide-react-native';
import { featureFlags } from '@/config/featureFlags';
import { colors } from '@/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        // Ink-muted, not the placeholder grey: a tab label is text someone has to read.
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: { backgroundColor: colors.surface },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Your path',
          tabBarIcon: ({ color }) => <Home color={color} size={24} strokeWidth={1.5} />,
        }}
      />
      {/* Games and Take a Moment are separate tabs on purpose: relaxation has no scores or
          "done" states, so it must never look like part of Daily Games. Each is hidden only
          when its flag is set to 'false'. */}
      <Tabs.Screen
        name="games"
        options={{
          title: 'Games',
          href: featureFlags.dailyGamesEnabled ? undefined : null,
          tabBarIcon: ({ color }) => <Puzzle color={color} size={24} strokeWidth={1.5} />,
        }}
      />
      <Tabs.Screen
        name="rewards"
        options={{
          title: 'Rewards',
          tabBarIcon: ({ color }) => <Trophy color={color} size={24} strokeWidth={1.5} />,
        }}
      />
      {/* Chat is hidden (Mark, 2026-12-08): it is still only a "coming soon" screen. The
          route file stays, so showing the tab again is removing `href: null` and giving it
          a title and an icon. */}
      <Tabs.Screen name="chat" options={{ href: null }} />
      <Tabs.Screen
        name="moment"
        options={{
          // The tab says "Moment": "Take a Moment" is cut short at this size on a phone
          // 375 points wide or less. The screen's own title is still "Take a Moment".
          title: 'Moment',
          href: featureFlags.takeAMomentEnabled ? undefined : null,
          tabBarIcon: ({ color }) => <Flower2 color={color} size={24} strokeWidth={1.5} />,
        }}
      />
    </Tabs>
  );
}
