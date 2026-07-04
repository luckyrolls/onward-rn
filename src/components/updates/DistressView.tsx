import { View, Text, Pressable, ScrollView, Linking, StyleSheet } from 'react-native';
import { Phone, MessageSquare, ExternalLink, X } from 'lucide-react-native';
import type { DistressResponse, DistressResource } from '@/types/domain';
import { colors, typography, spacing, radius } from '@/theme';

interface Props {
  response: DistressResponse;
  onClose: () => void;
}

function hrefFor(resource: DistressResource): string {
  switch (resource.kind) {
    case 'phone':
      return `tel:${resource.value}`;
    case 'text':
      return `sms:${resource.value}`;
    case 'url':
    default:
      return resource.value;
  }
}

function iconFor(kind: DistressResource['kind']) {
  const props = { size: 20, color: colors.primary } as const;
  if (kind === 'phone') return <Phone {...props} />;
  if (kind === 'text') return <MessageSquare {...props} />;
  return <ExternalLink {...props} />;
}

/**
 * The highest-stakes screen in the feature. Renders the backend's distress
 * response verbatim (message + resource rows). Calm and uncluttered — no ack, no
 * celebration, never alarming framing. Every string comes from the response.
 */
export default function DistressView({ response, onClose }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Close">
          <X size={24} color={colors.textSecondary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.message}>{response.message}</Text>

        {response.resources.length > 0 && (
          <View style={styles.resources}>
            {response.resources.map((resource, i) => (
              <Pressable
                key={`${resource.kind}-${i}`}
                style={styles.resourceRow}
                onPress={() => Linking.openURL(hrefFor(resource))}
              >
                {iconFor(resource.kind)}
                <Text style={styles.resourceLabel}>{resource.label}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
    gap: spacing.xl,
  },
  message: {
    ...typography.title,
    fontWeight: '400',
    color: colors.textPrimary,
    lineHeight: 32,
  },
  resources: {
    gap: spacing.md,
  },
  resourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  resourceLabel: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
    flex: 1,
  },
});
