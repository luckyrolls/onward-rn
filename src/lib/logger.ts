/**
 * Centralized logging. Silent in production, console in dev.
 * captureException is a stub today; swapped to Sentry pre-launch.
 * The signature must stay Sentry-compatible — do not change the function shape
 * without updating the eventual Sentry adapter.
 */

const isDev = __DEV__;

export const logger = {
  debug: (...args: unknown[]): void => {
    if (isDev) console.debug(...args);
  },
  info: (...args: unknown[]): void => {
    if (isDev) console.info(...args);
  },
  warn: (...args: unknown[]): void => {
    if (isDev) console.warn(...args);
  },
  error: (...args: unknown[]): void => {
    if (isDev) console.error(...args);
  },
  captureException: (error: unknown, context?: Record<string, unknown>): void => {
    console.error('[captureException]', error, context);
  },
};
