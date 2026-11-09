import { useMutation } from '@tanstack/react-query';
import { logger } from '@/lib/logger';
import {
  backendPost,
  BackendError,
  BackendNoSessionError,
  BackendTimeoutError,
} from '@/lib/backend';
import type { ParentUpdateResult, DistressResponse, DistressTier } from '@/types/domain';

interface SubmitInput {
  rawText: string;
  childId: string;
}

// Raw §2j response — we read only the parent-facing fields + the change signals.
// Classification internals (signals, confidence, provenance) are intentionally ignored.
interface ClassifyUpdateResponse {
  proposed_enrichments?: { applied?: boolean }[];
  milestones_recorded?: string[];
  ack_message?: string | null;
  redundant_questionnaires?: unknown[];
  distress?: {
    tier?: DistressTier;
    response?: DistressResponse | null;
  } | null;
}

/**
 * Submits a free-form parent update to the backend classifier (§2j
 * POST /classify-update). Self-scoped: user_id is derived server-side from the
 * Supabase JWT — we send only { raw_text, child_id }. For app callers the backend
 * forces persist=true / apply=true, so a successful call may have mutated the MLP.
 */
export function useSubmitParentUpdate() {
  return useMutation({
    mutationFn: async ({ rawText, childId }: SubmitInput): Promise<ParentUpdateResult> => {
      try {
        // No user_id — the backend self-scopes app callers from the token.
        const data = await backendPost<ClassifyUpdateResponse>('/classify-update', {
          raw_text: rawText,
          child_id: childId,
        });

        const distressTier: DistressTier = data.distress?.tier ?? 'none';
        const distressResponse = data.distress?.response ?? null;

        // MLP changed if a track activated, a milestone was recorded, or a
        // questionnaire became redundant (all cause a server-side rebuild).
        const mlpChanged =
          (data.proposed_enrichments?.some(e => e.applied === true) ?? false) ||
          (data.milestones_recorded?.length ?? 0) > 0 ||
          (data.redundant_questionnaires?.length ?? 0) > 0;

        return {
          // Distress leads — backend sends ack_message null when distress present.
          ackMessage: distressResponse ? null : (data.ack_message ?? null),
          distressTier,
          distressResponse,
          mlpChanged,
        };
      } catch (err) {
        // Message wording unchanged from before the shared helper.
        if (err instanceof BackendTimeoutError) throw new Error('classify-update timed out');
        if (err instanceof BackendNoSessionError) throw new Error('No active session');
        if (err instanceof BackendError) {
          const detail = err.detail ? ` — ${err.detail}` : '';
          throw new Error(`classify-update failed: ${err.code}${detail}`);
        }
        throw err;
      }
    },
    onError: (error) => {
      logger.captureException(error, { context: 'submitParentUpdate' });
    },
  });
}
