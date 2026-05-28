export interface MlpItem {
  id: string;
  itemId: string;
  itemType: 'lesson' | 'questionnaire';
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
  lessonName: string;
  description: string | null;
  withQuiz: boolean;
  quizOnboardingText: string | null;
  quizOnboardingImage: string | null;
  points: number;
  cards: SubSegment[];
}

export interface Questionnaire {
  id: string;
  questionnaireName: string;
  description: string | null;
  onboardingText: string | null;
  onboardingImage: string | null;
  isScoreBased: boolean;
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
