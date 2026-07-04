import { useMutation } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { logger } from '@/lib/logger';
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
      const baseUrl = process.env.EXPO_PUBLIC_BACKEND_URL;
      if (!baseUrl) throw new Error('EXPO_PUBLIC_BACKEND_URL not set');

      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) throw new Error('No active session');

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30_000);

      try {
        const response = await fetch(`${baseUrl}/classify-update`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          // No user_id — the backend self-scopes app callers from the token.
          body: JSON.stringify({ raw_text: rawText, child_id: childId }),
          signal: controller.signal,
        });

        if (!response.ok) {
          const body = await response.json().catch(() => null);
          const code = body?.error?.code ?? `http_${response.status}`;
          const detail = body?.error?.message ? ` — ${body.error.message}` : '';
          throw new Error(`classify-update failed: ${code}${detail}`);
        }

        const data = (await response.json()) as ClassifyUpdateResponse;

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
        if ((err as Error).name === 'AbortError') {
          throw new Error('classify-update timed out');
        }
        throw err;
      } finally {
        clearTimeout(timeout);
      }
    },
    onError: (error) => {
      logger.captureException(error, { context: 'submitParentUpdate' });
    },
  });
}
