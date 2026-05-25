import { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import UpcomingList from './UpcomingList';
import CompletedList from './CompletedList';
import FavoritesList from './FavoritesList';
import { colors, typography, spacing, radius } from '@/theme';

type Tab = 'upcoming' | 'completed' | 'favorites';

const TABS: { key: Tab; label: string }[] = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'completed', label: 'Completed' },
  { key: 'favorites', label: 'Favorites' },
];

export default function MlpTabs() {
  const [activeTab, setActiveTab] = useState<Tab>('upcoming');

  return (
    <View style={styles.container}>
      <View style={styles.control}>
        {TABS.map(tab => (
          <Pressable
            key={tab.key}
            style={[styles.segment, activeTab === tab.key && styles.segmentActive]}
            onPress={() => setActiveTab(tab.key)}
          >
            <Text style={[styles.label, activeTab === tab.key && styles.labelActive]}>
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.body}>
        {activeTab === 'upcoming' && <UpcomingList />}
        {activeTab === 'completed' && <CompletedList />}
        {activeTab === 'favorites' && <FavoritesList />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  control: {
    flexDirection: 'row',
    marginHorizontal: spacing.xl,
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    padding: 3,
  },
  segment: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: radius.pill,
  },
  segmentActive: { backgroundColor: colors.primary },
  label: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
  labelActive: { color: colors.textOnDark },
  body: { flex: 1 },
});
