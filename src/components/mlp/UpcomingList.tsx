import { FlatList, View, Text, ActivityIndicator, RefreshControl, StyleSheet } from 'react-native';
import { useUpcomingMlp } from '@/hooks/useUpcomingMlp';
import ItemCard from './ItemCard';
import ParentUpdateCard from '@/components/updates/ParentUpdateCard';
import { featureFlags } from '@/config/featureFlags';
import { colors, typography, spacing } from '@/theme';

export default function UpcomingList() {
  const { data, isLoading, error, refetch, isFetching } = useUpcomingMlp();

  if (isLoading) {
    return <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>;
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Something went wrong. Pull to retry.</Text>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={styles.content}
      data={data ?? []}
      keyExtractor={item => item.itemId}
      renderItem={({ item }) => <ItemCard item={item} variant="chip" />}
      ListHeaderComponent={featureFlags.freeformUpdatesEnabled ? <ParentUpdateCard /> : undefined}
      refreshControl={
        <RefreshControl
          refreshing={isFetching && !isLoading}
          onRefresh={() => { void refetch(); }}
          tintColor={colors.primary}
        />
      }
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            Nothing on your path right now.{'\n'}New lessons will appear here.
          </Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  content: { flexGrow: 1, paddingVertical: spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl },
  emptyText: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },
  errorText: { ...typography.body, color: colors.error, textAlign: 'center' },
});
