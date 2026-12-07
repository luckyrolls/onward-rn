import { supabase } from './supabase';

/**
 * The one way this app talks to moosii-cms-backend.
 *
 * Every app-facing backend route takes the same shape: the base URL from
 * EXPO_PUBLIC_BACKEND_URL (supplied per build by the EAS profile, so it points at the
 * Moosii or the financial deployment without any code knowing which), the signed-in
 * user's Supabase JWT as a bearer token, and a JSON body. The server always derives the
 * user from the token, never from the body.
 *
 * Callers get a typed result, or one of three typed errors so they can tell apart "the
 * request never went" from "the server said no". BackendError carries the server's
 * `code`, which matters because several routes use codes for ordinary user-facing states
 * rather than failures — `no_followup_configured` and `followup_lapsed`, for example.
 * Flattening those into a generic message, the way src/lib/errors.ts does for Supabase,
 * would make them unpresentable.
 *
 * Error *messages* deliberately stay with the callers: each route has its own wording
 * that predates this helper, and keeping it there preserves it exactly.
 */

// Long enough for a synchronous server-side MLP recompute, which is the slowest call.
export const BACKEND_TIMEOUT_MS = 30_000;

/** The server responded, and it was not a 2xx. `code` comes from the { error: { code, message } } envelope. */
export class BackendError extends Error {
  readonly code: string;
  readonly status: number;
  readonly detail: string | null;

  constructor(code: string, status: number, detail: string | null) {
    super(`backend ${status} ${code}`);
    this.name = 'BackendError';
    this.code = code;
    this.status = status;
    this.detail = detail;
  }
}

/** Per-call overrides. Only a route that is known to be slow should pass one. */
export interface BackendRequestOptions {
  /** Abort after this long instead of BACKEND_TIMEOUT_MS. */
  timeoutMs?: number;
}

/** The request was aborted at its timeout (BACKEND_TIMEOUT_MS unless the caller gave one). */
export class BackendTimeoutError extends Error {
  constructor() {
    super('backend request timed out');
    this.name = 'BackendTimeoutError';
  }
}

/** No Supabase session, so there is no token to send. The request was never made. */
export class BackendNoSessionError extends Error {
  constructor() {
    super('no active session');
    this.name = 'BackendNoSessionError';
  }
}

interface ErrorEnvelope {
  error?: { code?: string; message?: string };
}

/**
 * POSTs to an app-facing backend route and returns the parsed JSON body.
 *
 * @param path route path beginning with a slash, e.g. '/mlp/recompute'
 * @param body JSON body; defaults to {} because most routes take no arguments and
 *             derive everything from the token
 * @throws BackendNoSessionError, BackendTimeoutError, BackendError, or a plain Error
 *         when EXPO_PUBLIC_BACKEND_URL is unset
 */
export async function backendPost<T>(
  path: string,
  body: unknown = {},
  options?: BackendRequestOptions
): Promise<T> {
  return request<T>('POST', path, body, options);
}

/**
 * GETs an app-facing backend route and returns the parsed JSON body. Same auth, timeout
 * and error contract as backendPost.
 */
export async function backendGet<T>(path: string): Promise<T> {
  return request<T>('GET', path);
}

async function request<T>(
  method: 'GET' | 'POST',
  path: string,
  body?: unknown,
  options?: BackendRequestOptions
): Promise<T> {
  const baseUrl = process.env.EXPO_PUBLIC_BACKEND_URL;
  if (!baseUrl) throw new Error('EXPO_PUBLIC_BACKEND_URL not set');

  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) throw new BackendNoSessionError();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options?.timeoutMs ?? BACKEND_TIMEOUT_MS);

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      ...(method === 'POST' ? { body: JSON.stringify(body ?? {}) } : {}),
      signal: controller.signal,
    });

    if (!response.ok) {
      // The backend uses a standard envelope: { error: { code, message } }. A body that
      // is missing or unparseable falls back to the HTTP status as the code.
      const envelope = (await response.json().catch(() => null)) as ErrorEnvelope | null;
      throw new BackendError(
        envelope?.error?.code ?? `http_${response.status}`,
        response.status,
        envelope?.error?.message ?? null
      );
    }

    return (await response.json()) as T;
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw new BackendTimeoutError();
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}
