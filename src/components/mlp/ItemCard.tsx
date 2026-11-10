import { useState } from 'react';
import { View, Text, Image, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useFollowups } from '@/hooks/useFollowups';
import ActivityChoiceSheet from './ActivityChoiceSheet';
import type { MlpItem } from '@/types/domain';
import { colors, typography, spacing, radius } from '@/theme';
import TopicChip from './TopicChip';
import KindBadge from './KindBadge';

interface Props {
  item: MlpItem;
  variant?: 'thumbnail' | 'chip';
}

export default function ItemCard({ item, variant = 'thumbnail' }: Props) {
  const router = useRouter();
  const { data: followups = [] } = useFollowups();
  const [sheetOpen, setSheetOpen] = useState(false);

  // A PENDING activity opens the choice sheet instead of the cards, wherever it is tapped:
  // the user already committed, so re-reading is the least likely thing they want. The
  // cards stay reachable from the sheet's "Go through it again".
  const pending = followups.find(
    ({ row, show }) => row.lesson_id === item.itemId && show.kind === 'committed'
  );

  const handlePress = () => {
    if (item.itemType === 'lesson') {
      if (pending !== undefined) {
        setSheetOpen(true);
        return;
      }
      router.push(`/(app)/lesson/${item.itemId}`);
    } else if (item.itemType === 'questionnaire') {
      router.push(`/(app)/questionnaire/${item.itemId}`);
    }
  };

  return (
    <>
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      onPress={handlePress}
    >
      {variant === 'chip' ? (
        <View style={styles.chipContent}>
          <View style={styles.chipRow}>
            <TopicChip label={item.topicLabel} color={item.topicColor} />
            {item.kind !== null && <KindBadge kind={item.kind} />}
          </View>
          <Text style={styles.title} numberOfLines={2}>{item.itemName}</Text>
          {item.itemDescription !== null && (
            <Text style={styles.description} numberOfLines={2}>{item.itemDescription}</Text>
          )}
        </View>
      ) : (
        <>
          {item.taskImage !== null ? (
            <Image source={{ uri: item.taskImage }} style={styles.thumbnail} />
          ) : (
            <View style={[styles.thumbnail, styles.thumbnailPlaceholder]} />
          )}
          <View style={styles.content}>
            {item.kind !== null && <KindBadge kind={item.kind} />}
            <Text style={styles.title} numberOfLines={2}>{item.itemName}</Text>
            {item.itemDescription !== null && (
              <Text style={styles.description} numberOfLines={2}>{item.itemDescription}</Text>
            )}
            {item.trackName !== null && (
              <View style={styles.trackChip}>
                <Text style={styles.trackChipText}>{item.trackName}</Text>
              </View>
            )}
          </View>
        </>
      )}
    </Pressable>

    {pending !== undefined && sheetOpen && (
      <ActivityChoiceSheet
        visible
        onClose={() => setSheetOpen(false)}
        lessonId={item.itemId}
        lessonName={item.itemName}
        followupId={pending.row.id}
        isDue={pending.show.kind === 'committed' && pending.show.due}
      />
    )}
    </>
  );
}

const styles = StyleSheet.create({
  chipRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  card: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    marginHorizontal: spacing.xl,
    marginVertical: spacing.sm,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  cardPressed: { opacity: 0.85 },
  thumbnail: { width: 88, height: 88 },
  thumbnailPlaceholder: { backgroundColor: colors.accentBackground },
  content: {
    flex: 1,
    padding: spacing.md,
    gap: spacing.xs,
    justifyContent: 'center',
  },
  chipContent: {
    flex: 1,
    padding: spacing.md,
    gap: spacing.xs,
  },
  title: { ...typography.heading, color: colors.textPrimary },
  description: { ...typography.caption, color: colors.textSecondary },
  trackChip: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accentBackground,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  trackChipText: { ...typography.caption, color: colors.accent },
});
