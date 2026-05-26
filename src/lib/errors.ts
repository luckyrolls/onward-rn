export function toUserMessage(error: unknown): string | null {
  if (!error) return null;
  const code = (error as Record<string, unknown>)?.code as string | undefined;
  if (code === 'PGRST116') return "Couldn't find what we were looking for.";
  const message = String((error as Record<string, unknown>)?.message ?? '').toLowerCase();
  if (message.includes('network') || message.includes('fetch') || message.includes('failed to fetch')) {
    return 'Check your connection and try again.';
  }
  return 'Something went wrong. Please try again.';
}
