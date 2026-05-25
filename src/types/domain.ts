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
  cards: SubSegment[];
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
