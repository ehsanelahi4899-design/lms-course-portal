'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getCourse } from '../lib/data';
import { courseProgress, emptyProgress, loadProgress, pushRecent, saveProgress } from '../lib/progress';
import type { ProgressState, QuizAttempt } from '../lib/types';

interface ProgressContextValue {
  state: ProgressState;
  toggleLesson: (courseId: string, lessonId: string) => void;
  isLessonDone: (courseId: string, lessonId: string) => boolean;
  progressFor: (courseId: string) => number;
  toggleBookmark: (courseId: string) => void;
  isBookmarked: (courseId: string) => boolean;
  recordView: (courseId: string) => void;
  recordQuizAttempt: (attempt: QuizAttempt) => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

/**
 * Client-side learning state, persisted to localStorage.
 * Kept deliberately small and explicit — no external state library needed
 * for a single-user portal.
 */
export function ProgressProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ProgressState>(emptyProgress);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(loadProgress());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) saveProgress(state);
  }, [state, hydrated]);

  const toggleLesson = useCallback((courseId: string, lessonId: string) => {
    setState((prev) => {
      const done = prev.completed[courseId] ?? [];
      const next = done.includes(lessonId) ? done.filter((id) => id !== lessonId) : [...done, lessonId];
      return { ...prev, completed: { ...prev.completed, [courseId]: next } };
    });
  }, []);

  const isLessonDone = useCallback(
    (courseId: string, lessonId: string) => (state.completed[courseId] ?? []).includes(lessonId),
    [state.completed],
  );

  const progressFor = useCallback(
    (courseId: string) => {
      const course = getCourse(courseId);
      return course ? courseProgress(course, state.completed[courseId] ?? []) : 0;
    },
    [state.completed],
  );

  const toggleBookmark = useCallback((courseId: string) => {
    setState((prev) => ({
      ...prev,
      bookmarks: prev.bookmarks.includes(courseId) ? prev.bookmarks.filter((id) => id !== courseId) : [...prev.bookmarks, courseId],
    }));
  }, []);

  const isBookmarked = useCallback((courseId: string) => state.bookmarks.includes(courseId), [state.bookmarks]);

  const recordView = useCallback((courseId: string) => {
    setState((prev) => ({ ...prev, recentlyViewed: pushRecent(prev.recentlyViewed, courseId) }));
  }, []);

  const recordQuizAttempt = useCallback((attempt: QuizAttempt) => {
    setState((prev) => ({ ...prev, quizAttempts: [...prev.quizAttempts, attempt] }));
  }, []);

  const value = useMemo(
    () => ({ state, toggleLesson, isLessonDone, progressFor, toggleBookmark, isBookmarked, recordView, recordQuizAttempt }),
    [state, toggleLesson, isLessonDone, progressFor, toggleBookmark, isBookmarked, recordView, recordQuizAttempt],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used inside <ProgressProvider>');
  return ctx;
}
