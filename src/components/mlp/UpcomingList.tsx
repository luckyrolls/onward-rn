import { FlatList, View, Text, RefreshControl, StyleSheet } from 'react-native';
import { useUpcomingMlp } from '@/hooks/useUpcomingMlp';
import ItemCard from './ItemCard';
import ParentUpdateCard from '@/components/updates/ParentUpdateCard';
import ErrorView from '@/components/ui/ErrorView';
import WaitingView from '@/components/ui/WaitingView';
import { featureFlags } from '@/config/featureFlags';
import { retryMlpRecompute, useMlpRecomputeStatus } from '@/lib/mlpRecomputeStatus';
import { colors, typography, spacing } from '@/theme';

export default function UpcomingList() {
  const { data, isPending, error, refetch, isFetching } = useUpcomingMlp();
  const recompute = useMlpRecomputeStatus();

  // isPending, not isLoading: the query is disabled until the user id resolves, and a
  // disabled query reports isLoading:false. That window used to fall through to the
  // empty-path message.
  if (isPending) {
    return <WaitingView />;
  }

  if (error) {
    return (
      <ErrorView
        message="We couldn't load your path. Please check your connection and try again."
        onRetry={() => { void refetch(); }}
      />
    );
  }

  // An empty path while the first rebuild is still running is "not ready yet", not
  // "nothing here": right after sign-in the backend may need half a minute to wake.
  // If that rebuild failed, say so and offer it again rather than claim the path is empty.
  if (data.length === 0 && recompute === 'running') {
    return <WaitingView />;
  }
  if (data.length === 0 && recompute === 'failed') {
    return (
      <ErrorView
        message="We couldn't get your path ready. Please check your connection and try again."
        onRetry={retryMlpRecompute}
      />
    );
  }

  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={styles.content}
      data={data}
      keyExtractor={item => item.itemId}
      renderItem={({ item }) => <ItemCard item={item} variant="chip" />}
      ListHeaderComponent={featureFlags.freeformUpdatesEnabled ? <ParentUpdateCard /> : undefined}
      refreshControl={
        <RefreshControl
          refreshing={isFetching}
          onRefresh={() => { void refetch(); }}
          tintColor={colors.primary}
        />
      }
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            Nothing on your path right now.{'\n'}New guides will appear here.
          </Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  content: { flexGrow: 1, paddingVertical: spacing.md },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl },
  emptyText: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },
});
