import { useState } from 'react';
import { View, Text, Pressable, ScrollView, Linking, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Phone, MessageSquare, ExternalLink, Info, X } from 'lucide-react-native';
import Button from '@/components/ui/Button';
import { resourceHref } from '@/lib/updateResponses';
import type { ParentUpdateResult, SupportResource } from '@/types/domain';
import { colors, typography, spacing, radius } from '@/theme';

interface Props {
  result: ParentUpdateResult;
  onClose: () => void;
}

function iconFor(kind: string) {
  const props = { size: 22, color: colors.primary } as const;
  if (kind === 'phone') return <Phone {...props} />;
  if (kind === 'text') return <MessageSquare {...props} />;
  if (kind === 'url') return <ExternalLink {...props} />;
  return <Info {...props} />;
}

function hintFor(kind: string): string {
  if (kind === 'phone') return 'Calls this number';
  if (kind === 'text') return 'Opens a text message to this number';
  return 'Opens this link';
}

/**
 * The highest-stakes screen in the feature: what the backend wrote back to someone who
 * has just said how they are. It shows every item of `responses[]`, in the order
 * received, then the acknowledgement if there is one.
 *
 * Rules that must survive any restyle:
 *  - every message is shown in full. No `numberOfLines`, no "read more", and the screen
 *    scrolls, so a long message on a small phone at a large text size is still all there;
 *  - the wording is the backend's. Nothing here adds to, shortens or reframes a message;
 *  - a resource is a row to tap (phone → tel:, text → sms:). Its number is also printed,
 *    so it can be dialled by hand if the link cannot open on this device.
 *
 * The file keeps its inherited name; it now renders symptom and unknown kinds as well.
 */
export default function DistressView({ result, onClose }: Props) {
  const insets = useSafeAreaInsets();
  // Rows whose link would not open, keyed "item-resource", so the note sits under that row.
  const [unopened, setUnopened] = useState<ReadonlySet<string>>(new Set());

  function open(key: string, href: string) {
    Linking.openURL(href).catch(() => {
      setUnopened(prev => new Set(prev).add(key));
    });
  }

  function renderResource(resource: SupportResource, key: string) {
    const href = resourceHref(resource);
    // Print the number unless the label already says it.
    const showValue = resource.value.length > 0 && !resource.label.includes(resource.value);
    const body = (
      <>
        {iconFor(resource.kind)}
        <View style={styles.resourceText}>
          <Text style={styles.resourceLabel}>{resource.label}</Text>
          {showValue && <Text style={styles.resourceValue}>{resource.value}</Text>}
          {unopened.has(key) && (
            <Text style={styles.resourceNote}>
              {"We couldn't open that on this device."}
            </Text>
          )}
        </View>
      </>
    );

    if (!href) {
      return <View key={key} style={styles.resourceRow}>{body}</View>;
    }
    return (
      <Pressable
        key={key}
        style={({ pressed }) => [styles.resourceRow, pressed && styles.resourceRowPressed]}
        onPress={() => open(key, href)}
        accessibilityRole="link"
        accessibilityLabel={showValue ? `${resource.label}, ${resource.value}` : resource.label}
        accessibilityHint={hintFor(resource.kind)}
      >
        {body}
      </Pressable>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <Pressable
        style={styles.closeButton}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close"
      >
        <X size={24} color={colors.textSecondary} />
      </Pressable>

      <ScrollView contentContainerStyle={styles.content}>
        {result.responses.map((item, i) => (
          <View key={`${item.kind}-${i}`} style={[styles.item, i > 0 && styles.itemDivided]}>
            {item.message !== null && <Text style={styles.message}>{item.message}</Text>}
            {item.resources.map((resource, j) => renderResource(resource, `${i}-${j}`))}
          </View>
        ))}

        {result.ackMessage !== null && (
          <View style={[styles.item, result.responses.length > 0 && styles.itemDivided]}>
            <Text style={styles.message}>{result.ackMessage}</Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Button label="Done" onPress={onClose} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  closeButton: {
    alignSelf: 'flex-end',
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  item: {
    gap: spacing.md,
  },
  itemDivided: {
    marginTop: spacing.xl,
    paddingTop: spacing.xl,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  message: {
    ...typography.title,
    fontWeight: '400',
    color: colors.textPrimary,
    lineHeight: 32,
  },
  resourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  resourceRowPressed: {
    backgroundColor: colors.accentBackground,
  },
  resourceText: {
    flex: 1,
    gap: 2,
  },
  resourceLabel: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  resourceValue: {
    ...typography.body,
    color: colors.textSecondary,
  },
  resourceNote: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
