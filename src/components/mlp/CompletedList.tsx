import { FlatList, View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { useCompletedItems } from '@/hooks/useCompletedItems';
import ItemCard from './ItemCard';
import { colors, typography, spacing } from '@/theme';

export default function CompletedList() {
  const { data, isLoading, error } = useCompletedItems();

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
      keyExtractor={item => item.id}
      renderItem={({ item }) => <ItemCard item={item} />}
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            No completed items yet.{'\n'}Start your first lesson to see it here.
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
