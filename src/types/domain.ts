/** lessons.kind (backend migration 107). Questionnaire plan items carry null. */
export type LessonKind = 'lesson' | 'activity';

export interface MlpItem {
  id: string;
  itemId: string;
  itemType: 'lesson' | 'questionnaire';
  /** null for questionnaires, which are neither read nor done. */
  kind: LessonKind | null;
  itemName: string;
  itemDescription: string | null;
  taskImage: string | null;
  abbreviatedTitle: string | null;
  trackName: string | null;
  withQuiz: boolean;
  topicLabel: string | null;
  topicColor: string | null;
}

export interface SubSegment {
  id: string;
  title: string | null;
  content: string | null;
  image: string | null;
  sequence: number;
  layoutTop: 'text' | 'image';
}

export interface LessonDetail {
  id: string;
  segmentId: string | null;
  kind: LessonKind;
  /** lessons.followup_after_days (migration 113). null = "I'll do it" is not offered. */
  followupAfterDays: number | null;
  lessonName: string;
  description: string | null;
  withQuiz: boolean;
  quizOnboardingText: string | null;
  quizOnboardingImage: string | null;
  points: number;
  cards: SubSegment[];
}

export type QuestionnaireKind = 'diagnostic' | 'checkin';

export interface Questionnaire {
  id: string;
  questionnaireName: string;
  description: string | null;
  onboardingText: string | null;
  onboardingImage: string | null;
  kind: QuestionnaireKind;
  withQuiz: boolean;
  points: number;
}

export interface QuestionnaireAnswer {
  id: string;
  answerText: string;
  score: number | null;
  response: string | null;
}

export interface QuestionnaireQuestion {
  questionId: string;
  questionText: string;
  imageUrl: string | null;
  type: string | null;
  answers: QuestionnaireAnswer[];
}

export interface QuestionnaireWithQuestions extends Questionnaire {
  questions: QuestionnaireQuestion[];
}

export interface QuizAnswer {
  id: string;
  answerText: string;
  isCorrect: boolean;
  response: string | null;
}

export interface QuizQuestion {
  questionId: string;
  questionText: string;
  imageUrl: string | null;
  questionExplanation: string | null;
  answers: QuizAnswer[];
}

export interface DemographicAnswer {
  id: string;
  displayText: string;
  sortOrder: number;
}

export interface DemographicQuestion {
  id: string;
  questionKey: string;
  promptText: string;
  helpText: string | null;
  sortOrder: number;
  answers: DemographicAnswer[];
}

// Free-text updates (backend api-contract, POST /classify-update). The app only ever
// surfaces what the backend wrote FOR the person — the support responses and the
// acknowledgement — never the classification internals (signals, confidence, tiers,
// proposed or withheld tracks).

/** A way to reach help. `kind` decides the link: phone → tel:, text → sms:, url → the link itself. */
export interface SupportResource {
  /** Not narrowed to the known kinds on purpose: an unknown kind is shown, just not tappable. */
  kind: string;
  label: string;
  value: string;
}

/**
 * One item of the response's `responses[]`, after validation. Today's kinds are
 * `distress` (level strain | overwhelm | safety), `symptom` (a fixed "contact your care
 * team" message, no resources) and, on deployments with a child model, `health`.
 * `kind` stays a plain string so a kind this build has never heard of still renders.
 */
export interface SupportResponse {
  kind: string;
  level: string | null;
  /** Never empty: an item with neither a message nor a resource is dropped before it gets here. */
  message: string | null;
  resources: SupportResource[];
}

export interface ParentUpdateResult {
  /** `responses[]` in the order the backend sent them. Empty for an ordinary update. */
  responses: SupportResponse[];
  /** The ordinary acknowledgement. The backend sends null when a response above replaces it. */
  ackMessage: string | null;
}

// ---------------------------------------------------------------------------
// Activity follow-ups (api-contract §10; migrations 113, 115, 118)
// ---------------------------------------------------------------------------

/** What the end card offers. Sent as `choice` to POST /activities/:lessonId/finish. */
export type FinishChoice = 'did_it' | 'later' | 'not_for_me';

export type FollowupStatus = 'committed' | 'done' | 'skipped';

/**
 * A user_activity_followups row as the backend returns it. Only the fields this app reads
 * are listed; the routes return the whole row.
 */
export interface FollowupRow {
  id: string;
  lesson_id: string;
  status: FollowupStatus;
  due_at: string | null;
  resolved_at: string | null;
  /** Set exactly when done: who closed it. */
  resolved_by: 'self' | 'data' | null;
  verified_at: string | null;
  /** Advisory only (migration 118): who is expected to answer, not a gate. */
  verify_mode: 'data' | 'self';
}

/** POST /activities/:lessonId/finish */
export interface FinishActivityResponse {
  followup: FollowupRow;
  created: boolean;
  /** Moosies this call paid. The activity's own completion pays 0; "I did it" pays its points. */
  awarded: number;
}


/** A row from GET /activity-followups/recent — the table row plus display extras. */
export interface RecentFollowup extends FollowupRow {
  lesson_name: string | null;
  asks: number;
  /** Provenance of the resolving fact; null unless verified by data. */
  verified_source: 'demo-simulated' | 'seeded' | 'derived' | null;
}

/** GET /activity-followups/recent */
export interface RecentFollowupsResponse {
  followups: RecentFollowup[];
}

/** A row from GET /activity-followups/due. Only the fields this app reads. */
export interface DueFollowup {
  id: string;
  lesson_id: string;
  due_at: string;
  lapses_at: string | null;
}

/** GET /activity-followups/due */
export interface DueFollowupsResponse {
  followups: DueFollowup[];
}

export type FollowupAnswer = 'did_it' | 'not_yet';

/** POST /activity-followups/:id/answer */
export interface AnswerFollowupResponse {
  followup: FollowupRow;
  awarded: number;
}

/**
 * How one follow-up shows on the home card. `lapsed` is DERIVED, never stored: a committed
 * row whose due_at has passed but which /due omits has either exhausted its asks or run out
 * of grace. Deriving it that way means the client never hardcodes followup_max_asks or
 * followup_grace_days — /due already applies both.
 */
export type FollowupDisplay =
  | { kind: 'committed'; due: boolean }
  | { kind: 'done' }
  | { kind: 'skipped' }
  | { kind: 'lapsed' };
