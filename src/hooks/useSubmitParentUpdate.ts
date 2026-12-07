import { useMutation, useQueryClient } from '@tanstack/react-query';
import { logger } from '@/lib/logger';
import { backendPost, BackendError } from '@/lib/backend';
import { parseUpdateResponse } from '@/lib/updateResponses';
import type { ParentUpdateResult } from '@/types/domain';

interface SubmitInput {
  rawText: string;
}

/**
 * How long to wait for POST /classify-update. Far longer than BACKEND_TIMEOUT_MS because
 * this one call can stack two slow things: the Render instance waking from sleep (20–30 s)
 * and then the AI call. Giving up early is worse than waiting here — the backend may still
 * finish and save the update, and the person would be told it failed and send it twice.
 */
export const UPDATE_TIMEOUT_MS = 120_000;

/** The backend's codes for "free-text updates are not set up on this deployment". Both are 503. */
const UNAVAILABLE_CODES = new Set(['classify_prompt_missing', 'response_copy_missing']);

/**
 * Why a send failed, reduced to the two things the sheet can say:
 *  - `unavailable`: the backend answered that updates are not set up. Trying again will not help.
 *  - `failed`: everything else — no network, a timeout, or any other refusal. Worth trying again.
 */
export class UpdateSendError extends Error {
  readonly reason: 'unavailable' | 'failed';

  constructor(reason: 'unavailable' | 'failed', cause: unknown) {
    super(`classify-update ${reason}: ${cause instanceof Error ? cause.message : String(cause)}`);
    this.name = 'UpdateSendError';
    this.reason = reason;
  }
}

/**
 * Sends a free-text update to the backend classifier (POST /classify-update).
 *
 * The body is `{ raw_text }` and nothing else. The user comes from the Supabase JWT, and
 * onward has no child in its data model: the onward backend REFUSES a `child_id` with 400,
 * so do not add one back. For app callers the backend always saves the update and applies
 * what it finds, and it rebuilds the path before it answers — so a success may have changed
 * the path, and the path query is refreshed on every success rather than guessed at.
 */
export function useSubmitParentUpdate() {
  const queryClient = useQueryClient();

  return useMutation<ParentUpdateResult, UpdateSendError, SubmitInput>({
    mutationFn: async ({ rawText }) => {
      try {
        const data = await backendPost<unknown>(
          '/classify-update',
          { raw_text: rawText },
          { timeoutMs: UPDATE_TIMEOUT_MS }
        );
        return parseUpdateResponse(data);
      } catch (err) {
        const unavailable = err instanceof BackendError && UNAVAILABLE_CODES.has(err.code);
        throw new UpdateSendError(unavailable ? 'unavailable' : 'failed', err);
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['mlp', 'upcoming'] });
    },
    onError: (error) => {
      logger.captureException(error, { context: 'submitParentUpdate' });
    },
  });
}
