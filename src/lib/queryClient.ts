import { QueryClient } from '@tanstack/react-query';

function isClientError(error: unknown): boolean {
  if (error != null && typeof error === 'object' && 'status' in error) {
    const { status } = error as { status: unknown };
    return typeof status === 'number' && status >= 400 && status < 500;
  }
  return false;
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: (failureCount, error) =>
        !isClientError(error) && failureCount < 3,
    },
  },
});
