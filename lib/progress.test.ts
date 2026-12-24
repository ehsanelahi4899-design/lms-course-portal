import { describe, expect, it } from 'vitest';
import { courses } from './data';
import { countAnswered, courseProgress, filterCourses, parseProgress, pushRecent, scoreQuiz, secondsRemaining, unansweredIndices } from './progress';

describe('courseProgress', () => {
  const course = courses[0]; // React Fundamentals, 6 lessons

  it('is 0% with no completed lessons', () => {
    expect(courseProgress(course, [])).toBe(0);
  });

  it('is 50% with half the lessons done', () => {
    expect(courseProgress(course, ['rf-1', 'rf-2', 'rf-3'])).toBe(50);
  });

  it('is 100% when every lesson is done', () => {
    expect(courseProgress(course, course.lessons.map((l) => l.id))).toBe(100);
  });

  it('ignores unknown lesson ids', () => {
    expect(courseProgress(course, ['not-a-lesson'])).toBe(0);
  });
});

describe('scoreQuiz', () => {
  const quiz = courses[0].quiz; // 5 questions: single, boolean, multiple, single, single

  it('scores a perfect attempt at 100% and passes', () => {
    const answers: Record<string, number[]> = {
      'rf-q1': [1],
      'rf-q2': [1],
      'rf-q3': [0, 1, 3],
      'rf-q4': [1],
      'rf-q5': [2],
    };
    const result = scoreQuiz(quiz, answers);
    expect(result.correctCount).toBe(5);
    expect(result.scorePct).toBe(100);
    expect(result.passed).toBe(true);
  });

  it('gives no partial credit for a multi-select with a missing option', () => {
    const answers: Record<string, number[]> = { 'rf-q3': [0, 1] }; // missing index 3
    const result = scoreQuiz(quiz, answers);
    expect(result.results.find((r) => r.question.id === 'rf-q3')?.correct).toBe(false);
  });

  it('gives no credit for a multi-select with an extra wrong option', () => {
    const answers: Record<string, number[]> = { 'rf-q3': [0, 1, 2, 3] }; // index 2 is wrong
    const result = scoreQuiz(quiz, answers);
    expect(result.results.find((r) => r.question.id === 'rf-q3')?.correct).toBe(false);
  });

  it('fails below the pass mark', () => {
    const answers: Record<string, number[]> = { 'rf-q1': [1] }; // 1 of 5 = 20%
    const result = scoreQuiz(quiz, answers);
    expect(result.scorePct).toBe(20);
    expect(result.passed).toBe(false);
  });

  it('treats unanswered questions as incorrect', () => {
    const result = scoreQuiz(quiz, {});
    expect(result.correctCount).toBe(0);
    expect(result.scorePct).toBe(0);
  });
});

describe('countAnswered', () => {
  it('counts only questions with a selection', () => {
    expect(countAnswered({})).toBe(0);
    expect(countAnswered({ 'rf-q1': [1], 'rf-q3': [0, 1, 3] })).toBe(2);
  });

  it('does not count a multi-select toggled back to empty', () => {
    expect(countAnswered({ 'rf-q1': [1], 'rf-q3': [] })).toBe(1);
  });
});

describe('unansweredIndices', () => {
  const quiz = courses[0].quiz; // 5 questions, rf-q1 … rf-q5

  it('lists every question when nothing is answered, and none when all are', () => {
    expect(unansweredIndices(quiz, {})).toEqual([0, 1, 2, 3, 4]);
    const all = Object.fromEntries(quiz.questions.map((q) => [q.id, [0]]));
    expect(unansweredIndices(quiz, all)).toEqual([]);
  });

  it('keeps quiz order and treats a toggled-empty multi-select as unanswered', () => {
    expect(unansweredIndices(quiz, { 'rf-q1': [1], 'rf-q3': [], 'rf-q5': [2] })).toEqual([1, 2, 3]);
  });
});

describe('secondsRemaining', () => {
  const deadline = 1_700_000_000_000;

  it('counts real elapsed time, so a throttled background tab gains nothing', () => {
    // A tick-decrementing countdown would still show ~300 here if its
    // one-second timers were throttled while the tab was in the background.
    expect(secondsRemaining(deadline, deadline - 300_000)).toBe(300);
    expect(secondsRemaining(deadline, deadline - 61_000)).toBe(61);
  });

  it('shows a part-second remaining as one second and never goes negative', () => {
    expect(secondsRemaining(deadline, deadline - 400)).toBe(1);
    expect(secondsRemaining(deadline, deadline)).toBe(0);
    expect(secondsRemaining(deadline, deadline + 5_000)).toBe(0);
  });
});

describe('filterCourses', () => {
  const base = { query: '', category: 'All', level: 'All', maxDurationHours: null, minRating: 0 };

  it('returns everything with no filters', () => {
    expect(filterCourses(courses, base)).toHaveLength(courses.length);
  });

  it('searches title, tagline and skills', () => {
    expect(filterCourses(courses, { ...base, query: 'docker' })).toHaveLength(1);
    expect(filterCourses(courses, { ...base, query: 'tensorflow' })).toHaveLength(1);
  });

  it('matches each search word across different fields', () => {
    // "react" is in the title, "hooks" only in the skills — the old
    // whole-phrase search found nothing for this query.
    const result = filterCourses(courses, { ...base, query: 'react hooks' });
    expect(result.map((c) => c.id)).toEqual(['react-fundamentals']);
    expect(filterCourses(courses, { ...base, query: 'machine tensorflow' })).toHaveLength(1);
  });

  it('requires every search word to match and searches instructor and category', () => {
    expect(filterCourses(courses, { ...base, query: 'react tensorflow' })).toHaveLength(0);
    expect(filterCourses(courses, { ...base, query: 'ehsan docker' })).toHaveLength(1);
    expect(filterCourses(courses, { ...base, query: 'data science' }).every((c) => c.category === 'Data Science')).toBe(true);
  });

  it('filters by category and level together', () => {
    const result = filterCourses(courses, { ...base, category: 'Web Development', level: 'Intermediate' });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((c) => c.category === 'Web Development' && c.level === 'Intermediate')).toBe(true);
  });

  it('filters by maximum duration and minimum rating', () => {
    const result = filterCourses(courses, { ...base, maxDurationHours: 9, minRating: 4.7 });
    expect(result.every((c) => c.durationHours <= 9 && c.rating >= 4.7)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
  });

  it('returns an empty list when nothing matches', () => {
    expect(filterCourses(courses, { ...base, query: 'quantum astrophysics' })).toHaveLength(0);
  });
});

describe('pushRecent', () => {
  it('puts the newest course first without duplicates and caps the list', () => {
    expect(pushRecent(['a', 'b', 'c'], 'b')).toEqual(['b', 'a', 'c']);
    expect(pushRecent(['a', 'b', 'c', 'd', 'e'], 'f', 5)).toEqual(['f', 'a', 'b', 'c', 'd']);
  });
});

describe('parseProgress', () => {
  it('keeps a well-formed saved state unchanged', () => {
    const saved = {
      completed: { 'react-fundamentals': ['rf-1', 'rf-2'] },
      bookmarks: ['react-fundamentals'],
      recentlyViewed: ['react-fundamentals'],
      quizAttempts: [
        { courseId: 'react-fundamentals', scorePct: 80, correctCount: 4, totalCount: 5, passed: true, completedAt: '2026-12-13T20:00:00.000Z' },
      ],
    };
    expect(parseProgress(saved)).toEqual(saved);
  });

  it('falls back to empty progress for non-object values', () => {
    const empty = { completed: {}, bookmarks: [], recentlyViewed: [], quizAttempts: [] };
    expect(parseProgress(null)).toEqual(empty);
    expect(parseProgress('react-fundamentals')).toEqual(empty);
    expect(parseProgress(['react-fundamentals'])).toEqual(empty);
  });

  it('drops malformed fields instead of passing them to the UI', () => {
    const result = parseProgress({
      completed: { 'react-fundamentals': ['rf-1', 42], 'other-course': 'rf-2' },
      bookmarks: 'react-fundamentals',
      recentlyViewed: ['react-fundamentals', null],
      quizAttempts: [
        { courseId: 'react-fundamentals', scorePct: '80', correctCount: 4, totalCount: 5, passed: true, completedAt: '2026-12-13T20:00:00.000Z' },
        { courseId: 'react-fundamentals', scorePct: 60, correctCount: 3, totalCount: 5, passed: false, completedAt: '2026-12-13T21:00:00.000Z' },
      ],
    });
    expect(result.completed).toEqual({ 'react-fundamentals': ['rf-1'] });
    expect(result.bookmarks).toEqual([]);
    expect(result.recentlyViewed).toEqual(['react-fundamentals']);
    expect(result.quizAttempts).toHaveLength(1);
    expect(result.quizAttempts[0].scorePct).toBe(60);
  });

  it('removes duplicate ids from saved lists, keeping first-seen order', () => {
    const result = parseProgress({
      completed: { 'react-fundamentals': ['rf-1', 'rf-1', 'rf-2'] },
      bookmarks: ['react-fundamentals', 'react-fundamentals'],
      recentlyViewed: ['react-fundamentals', 'nextjs-app-router', 'react-fundamentals'],
      quizAttempts: [],
    });
    expect(result.completed).toEqual({ 'react-fundamentals': ['rf-1', 'rf-2'] });
    expect(result.bookmarks).toEqual(['react-fundamentals']);
    expect(result.recentlyViewed).toEqual(['react-fundamentals', 'nextjs-app-router']);
  });
});
