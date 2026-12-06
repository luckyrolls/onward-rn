// Inherited from moosii-rn. Canonical string values must match exactly what is stored in
// tracks.financial_status[] — the backend's track assignment compares them as text.

export const FINANCIAL_STATUS_OPTIONS = [
  'Struggling',
  'Okay',
  "I'm comfortable",
  'All good here',
  'Decline to state',
] as const;

export type FinancialStatus = typeof FINANCIAL_STATUS_OPTIONS[number];
