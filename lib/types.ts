export type Level = 'Beginner' | 'Intermediate' | 'Advanced';
export type Category = 'Web Development' | 'Data Science' | 'Design' | 'Cloud & DevOps';

export interface Lesson {
  id: string;
  title: string;
  durationMin: number;
  /** Short written lesson body shown in the player (the "video" is simulated). */
  body: string;
  keyPoints: string[];
}

export type QuestionKind = 'single' | 'multiple' | 'boolean';

export interface QuizQuestion {
  id: string;
  kind: QuestionKind;
  question: string;
  options: string[];
  /** Indices into `options` that are correct. */
  correctIndices: number[];
  explanation: string;
}

export interface Quiz {
  id: string;
  title: string;
  timeLimitSec: number;
  passMarkPct: number;
  questions: QuizQuestion[];
}

export interface Course {
  id: string;
  title: string;
  tagline: string;
  description: string;
  category: Category;
  level: Level;
  durationHours: number;
  rating: number;
  students: number;
  instructor: string;
  instructorRole: string;
  accent: string;
  lessons: Lesson[];
  quiz: Quiz;
  skills: string[];
}

export interface QuizAttempt {
  courseId: string;
  scorePct: number;
  correctCount: number;
  totalCount: number;
  passed: boolean;
  completedAt: string; // ISO
}

export interface ProgressState {
  /** courseId -> completed lesson ids */
  completed: Record<string, string[]>;
  bookmarks: string[];
  recentlyViewed: string[];
  quizAttempts: QuizAttempt[];
}
