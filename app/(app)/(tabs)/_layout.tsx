import { Tabs } from 'expo-router';
import { Home, Users, Trophy, MessageCircle, Wrench } from 'lucide-react-native';
import { colors } from '@/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textDisabled,
        tabBarStyle: { backgroundColor: colors.surface },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <Home color={color} size={24} strokeWidth={1.5} />,
        }}
      />
      <Tabs.Screen
        name="village"
        options={{
          title: 'Village',
          tabBarIcon: ({ color }) => <Users color={color} size={24} strokeWidth={1.5} />,
        }}
      />
      <Tabs.Screen
        name="rewards"
        options={{
          title: 'Rewards',
          tabBarIcon: ({ color }) => <Trophy color={color} size={24} strokeWidth={1.5} />,
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: 'Chat',
          tabBarIcon: ({ color }) => <MessageCircle color={color} size={24} strokeWidth={1.5} />,
        }}
      />
      <Tabs.Screen
        name="toolbox"
        options={{
          title: 'Toolbox',
          tabBarIcon: ({ color }) => <Wrench color={color} size={24} strokeWidth={1.5} />,
        }}
      />
    </Tabs>
  );
}
