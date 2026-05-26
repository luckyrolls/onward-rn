// Canonical string values must match exactly what's stored in tracks.financial_status[],
// tracks.co_parenting_status[], and tracks.user_gender[] arrays — the view uses these
// for track assignment.

export const FINANCIAL_STATUS_OPTIONS = [
  'Struggling',
  'Okay',
  "I'm comfortable",
  'All good here',
  'Decline to state',
] as const;

export const PARENTING_STATUS_OPTIONS = [
  'Co-parenting - Married',
  'Co-parenting - Not Married',
  'Single parent',
  'Other',
  'Decline to state',
] as const;

export const GENDER_OPTIONS = [
  'Male',
  'Female',
  'Non-binary',
  'Decline to state',
] as const;

export const CHILD_GENDER_OPTIONS = ['Boy', 'Girl', 'Non-binary', 'Prefer not to say'] as const;

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

export type FinancialStatus = typeof FINANCIAL_STATUS_OPTIONS[number];
export type ParentingStatus = typeof PARENTING_STATUS_OPTIONS[number];
export type Gender = typeof GENDER_OPTIONS[number];
export type ChildGender = typeof CHILD_GENDER_OPTIONS[number];
export type Month = typeof MONTHS[number];
