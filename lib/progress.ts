import type { Course, ProgressState, Quiz, QuizAttempt, QuizQuestion } from './types';

/* ------------------------------------------------------------------ */
/* Pure logic (unit-tested)                                            */
/* ------------------------------------------------------------------ */

/** Percentage of a course's lessons completed, rounded to a whole number. */
export function courseProgress(course: Course, completedLessonIds: string[]): number {
  if (course.lessons.length === 0) return 0;
  const done = course.lessons.filter((l) => completedLessonIds.includes(l.id)).length;
  return Math.round((done / course.lessons.length) * 100);
}

export interface QuestionResult {
  question: QuizQuestion;
  selected: number[];
  correct: boolean;
}

/**
 * Scores a quiz attempt. A question counts as correct only when the selected
 * set exactly matches the correct set — no partial credit for multi-select.
 */
export function scoreQuiz(quiz: Quiz, answers: Record<string, number[]>): { results: QuestionResult[]; correctCount: number; scorePct: number; passed: boolean } {
  const results: QuestionResult[] = quiz.questions.map((q) => {
    const selected = [...(answers[q.id] ?? [])].sort((a, b) => a - b);
    const correct = [...q.correctIndices].sort((a, b) => a - b);
    const isCorrect = selected.length === correct.length && selected.every((v, i) => v === correct[i]);
    return { question: q, selected, correct: isCorrect };
  });
  const correctCount = results.filter((r) => r.correct).length;
  const scorePct = quiz.questions.length === 0 ? 0 : Math.round((correctCount / quiz.questions.length) * 100);
  return { results, correctCount, scorePct, passed: scorePct >= quiz.passMarkPct };
}

/**
 * How many questions currently have an answer. A multi-select question whose
 * options were all toggled back off keeps an empty selection, so it must not
 * count as answered.
 */
export function countAnswered(answers: Record<string, number[]>): number {
  return Object.values(answers).filter((selected) => selected.length > 0).length;
}

/**
 * Indexes of questions with no selection yet, in quiz order. Used to warn
 * before submitting — an unanswered question scores as wrong, so someone who
 * skipped a question on the way through should get the chance to go back to
 * it instead of finding out only in the results. A multi-select toggled back
 * to empty counts as unanswered, matching countAnswered.
 */
export function unansweredIndices(quiz: Quiz, answers: Record<string, number[]>): number[] {
  return quiz.questions.flatMap((q, i) => ((answers[q.id] ?? []).length === 0 ? [i] : []));
}

/**
 * Whole seconds left until a quiz deadline. Derived from the wall clock
 * rather than by decrementing on each timer tick, because browsers throttle
 * timers in background tabs — a tick-counting countdown would quietly give
 * extra time whenever the tab loses focus. A part-second remaining still
 * counts as a second, so the display reaches 0 only at the deadline itself.
 */
export function secondsRemaining(deadlineMs: number, nowMs: number): number {
  return Math.max(0, Math.ceil((deadlineMs - nowMs) / 1000));
}

export interface CourseFilters {
  query: string;
  category: string;
  level: string;
  maxDurationHours: number | null;
  minRating: number;
}

/**
 * Catalogue search + filters. Every word in `query` must match somewhere in
 * the title, tagline, skills, instructor or category, so a search like
 * "react hooks" finds the React course (title + skill) instead of needing
 * the exact phrase to appear in a single field.
 */
export function filterCourses(all: Course[], filters: CourseFilters): Course[] {
  const terms = filters.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return all.filter((c) => {
    const haystacks = [c.title, c.tagline, c.instructor, c.category, ...c.skills].map((s) => s.toLowerCase());
    const matchesQuery = terms.every((term) => haystacks.some((h) => h.includes(term)));
    const matchesCategory = filters.category === 'All' || c.category === filters.category;
    const matchesLevel = filters.level === 'All' || c.level === filters.level;
    const matchesDuration = filters.maxDurationHours === null || c.durationHours <= filters.maxDurationHours;
    const matchesRating = c.rating >= filters.minRating;
    return matchesQuery && matchesCategory && matchesLevel && matchesDuration && matchesRating;
  });
}

/** Most recently viewed first, capped at `limit`, without duplicates. */
export function pushRecent(recent: string[], courseId: string, limit = 5): string[] {
  return [courseId, ...recent.filter((id) => id !== courseId)].slice(0, limit);
}

/* ------------------------------------------------------------------ */
/* Persistence (localStorage, client-side only)                        */
/* ------------------------------------------------------------------ */

export const STORAGE_KEY = 'learnsphere.progress.v1';

export const emptyProgress: ProgressState = { completed: {}, bookmarks: [], recentlyViewed: [], quizAttempts: [] };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  // Drop duplicates too: a repeated id in recentlyViewed would render the
  // same course card twice with the same React key in the recent strip.
  return [...new Set(value.filter((item): item is string => typeof item === 'string'))];
}

function isQuizAttempt(value: unknown): value is QuizAttempt {
  if (!isRecord(value)) return false;
  return (
    typeof value.courseId === 'string' &&
    typeof value.scorePct === 'number' &&
    Number.isFinite(value.scorePct) &&
    typeof value.correctCount === 'number' &&
    Number.isFinite(value.correctCount) &&
    typeof value.totalCount === 'number' &&
    Number.isFinite(value.totalCount) &&
    typeof value.passed === 'boolean' &&
    typeof value.completedAt === 'string'
  );
}

/**
 * Validates progress read back from storage. Valid JSON with the wrong shape
 * (an older saved version, a hand-edited value) would otherwise reach the UI
 * as e.g. a string where an array is expected and break bookmark, recent and
 * quiz lookups, so anything malformed falls back to an empty value instead.
 */
export function parseProgress(value: unknown): ProgressState {
  if (!isRecord(value)) return { completed: {}, bookmarks: [], recentlyViewed: [], quizAttempts: [] };
  const completed: Record<string, string[]> = {};
  if (isRecord(value.completed)) {
    for (const [courseId, lessonIds] of Object.entries(value.completed)) {
      if (Array.isArray(lessonIds)) completed[courseId] = stringList(lessonIds);
    }
  }
  return {
    completed,
    bookmarks: stringList(value.bookmarks),
    recentlyViewed: stringList(value.recentlyViewed),
    quizAttempts: Array.isArray(value.quizAttempts) ? value.quizAttempts.filter(isQuizAttempt) : [],
  };
}

export function loadProgress(): ProgressState {
  if (typeof window === 'undefined') return emptyProgress;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyProgress;
    return parseProgress(JSON.parse(raw));
  } catch {
    return emptyProgress;
  }
}

export function saveProgress(state: ProgressState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage unavailable — the in-memory state still works for the session.
  }
}

export function bestAttempt(attempts: QuizAttempt[], courseId: string): QuizAttempt | undefined {
  return attempts
    .filter((a) => a.courseId === courseId)
    .sort((a, b) => b.scorePct - a.scorePct)[0];
}
