import { useState } from 'react';
import { FlatList, View, Text, Pressable, ActivityIndicator, RefreshControl, StyleSheet } from 'react-native';
import { useFollowups, type FollowupCardRow } from '@/hooks/useFollowups';
import ActivityChoiceSheet from './ActivityChoiceSheet';
import { colors, typography, spacing, radius } from '@/theme';

/**
 * The "To do" tab: activities the user committed to and hasn't resolved.
 *
 * Shows committed rows whether or not they are due, with the due ones marked — the home
 * Follow-ups card shows only the due nudge, so this is where a waiting commitment lives.
 * Lapsed rows are left out: their asks or grace are spent, so there is nothing useful to
 * ask (see useFollowups for how lapsed is derived).
 */
export default function ToDoList() {
  const { data = [], isLoading, error, refetch, isFetching } = useFollowups();
  const [open, setOpen] = useState<FollowupCardRow | null>(null);

  const rows = data.filter(({ show }) => show.kind === 'committed');

  if (isLoading) {
    return <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>;
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>⚠ Something went wrong. Pull to retry.</Text>
      </View>
    );
  }

  return (
    <>
      <FlatList
        style={styles.list}
        contentContainerStyle={styles.content}
        data={rows}
        keyExtractor={item => item.row.id}
        refreshControl={
          <RefreshControl
            refreshing={isFetching && !isLoading}
            onRefresh={() => { void refetch(); }}
            tintColor={colors.primary}
          />
        }
        renderItem={({ item }) => {
          const due = item.show.kind === 'committed' && item.show.due;
          return (
            <Pressable
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
              onPress={() => setOpen(item)}
            >
              <View style={styles.row}>
                <Text style={styles.name} numberOfLines={2}>
                  {item.row.lesson_name ?? 'Activity'}
                </Text>
                {due && (
                  <View style={styles.dueBadge}>
                    <Text style={styles.dueText}>Due</Text>
                  </View>
                )}
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View style={styles.center}>
            <Text style={styles.emptyText}>Nothing to do right now.</Text>
          </View>
        }
      />

      {open !== null && (
        <ActivityChoiceSheet
          visible
          onClose={() => setOpen(null)}
          lessonId={open.row.lesson_id}
          lessonName={open.row.lesson_name ?? 'Activity'}
          followupId={open.row.id}
          isDue={open.show.kind === 'committed' && open.show.due}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  content: { flexGrow: 1, paddingVertical: spacing.md, paddingHorizontal: spacing.xl, gap: spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl },
  emptyText: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },
  errorText: { ...typography.body, color: colors.error, textAlign: 'center' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  cardPressed: { backgroundColor: colors.accentBackground },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { ...typography.heading, color: colors.textPrimary, flex: 1 },
  dueBadge: {
    backgroundColor: colors.accentBackground,
    borderColor: colors.accentBorder,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  dueText: {
    ...typography.caption,
    color: colors.accent,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
