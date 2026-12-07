'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import type { Course } from '../lib/types';
import { Certificate } from './Certificate';
import { useProgress } from './ProgressProvider';
import { ProgressBar } from './ProgressBar';
import { Quiz } from './Quiz';

type Tab = 'lessons' | 'quiz';

/**
 * Lesson player: lesson list, lesson body, mark-complete with animated
 * progress, next/previous navigation, and the timed quiz on a second tab.
 * Reads `?tab=quiz` from the URL so course pages can deep-link to the quiz.
 */
export function LearnView({ course }: { course: Course }) {
  const searchParams = useSearchParams();
  const { toggleLesson, isLessonDone, progressFor, recordView } = useProgress();
  const [tab, setTab] = useState<Tab>(searchParams.get('tab') === 'quiz' ? 'quiz' : 'lessons');
  const [activeLessonId, setActiveLessonId] = useState(course.lessons[0]?.id ?? '');
  const progress = progressFor(course.id);

  useEffect(() => {
    recordView(course.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course.id]);

  const activeLesson = useMemo(
    () => course.lessons.find((l) => l.id === activeLessonId) ?? course.lessons[0],
    [course.lessons, activeLessonId],
  );
  const activeIndex = course.lessons.findIndex((l) => l.id === activeLesson.id);
  const done = isLessonDone(course.id, activeLesson.id);

  return (
    <div className="space-y-6">
      <Link href={`/courses/${course.id}`} className="text-sm font-medium text-violet-700 transition hover:text-violet-900">
        ← Back to {course.title}
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{course.title}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Lesson {activeIndex + 1} of {course.lessons.length} · {course.durationHours} hours total
          </p>
        </div>
        <div className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm" role="tablist" aria-label="Learning view">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'lessons'}
            onClick={() => setTab('lessons')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${tab === 'lessons' ? 'bg-violet-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            Lessons
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'quiz'}
            onClick={() => setTab('quiz')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${tab === 'quiz' ? 'bg-violet-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            Final quiz
          </button>
        </div>
      </div>

      <div className="max-w-md">
        <ProgressBar value={progress} />
      </div>

      {progress === 100 && tab === 'lessons' && (
        <div className="animate-slide-up">
          <Certificate course={course} studentName="Ehsan Elahi" />
        </div>
      )}

      {tab === 'quiz' ? (
        <div className="max-w-3xl">
          <Quiz quiz={course.quiz} courseId={course.id} />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Lesson list */}
          <aside className="order-2 lg:order-1" aria-label="Lesson list">
            <ol className="space-y-2">
              {course.lessons.map((lesson, i) => {
                const isActive = lesson.id === activeLesson.id;
                const isDone = isLessonDone(course.id, lesson.id);
                return (
                  <li key={lesson.id}>
                    <button
                      type="button"
                      onClick={() => setActiveLessonId(lesson.id)}
                      aria-current={isActive ? 'true' : undefined}
                      className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition ${
                        isActive ? 'border-violet-500 bg-violet-50 shadow-sm' : 'border-slate-200 bg-white hover:border-violet-300 hover:bg-violet-50/50'
                      }`}
                    >
                      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${isDone ? 'bg-emerald-500 text-white' : isActive ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-600'}`} aria-hidden="true">
                        {isDone ? '✓' : i + 1}
                      </span>
                      <span className="min-w-0">
                        <span className={`block truncate text-sm font-semibold ${isActive ? 'text-violet-900' : 'text-slate-900'}`}>{lesson.title}</span>
                        <span className="text-xs text-slate-500">{lesson.durationMin} min</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </aside>

          {/* Lesson player */}
          <section className="order-1 lg:order-2 lg:col-span-2" aria-label={`Lesson: ${activeLesson.title}`}>
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {/* Simulated video player */}
              <div className="relative flex h-56 items-center justify-center bg-slate-900 sm:h-72" role="img" aria-label={`Video lesson: ${activeLesson.title}`}>
                <div className="absolute inset-0 opacity-20" style={{ background: `radial-gradient(circle at 30% 20%, ${course.accent}, transparent 60%)` }} aria-hidden="true" />
                <div className="relative text-center">
                  <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/15 text-2xl text-white ring-2 ring-white/40 backdrop-blur" aria-hidden="true">
                    ▶
                  </span>
                  <p className="mt-4 px-4 text-base font-bold text-white">{activeLesson.title}</p>
                  <p className="mt-1 text-xs text-slate-300">Video lesson · {activeLesson.durationMin} min · transcript below</p>
                </div>
                <span className="absolute bottom-3 right-3 rounded-md bg-black/60 px-2 py-1 font-mono text-xs text-white">{activeLesson.durationMin}:00</span>
              </div>
              <div className="p-6">
                <h2 className="text-xl font-bold text-slate-900">{activeLesson.title}</h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{activeLesson.body}</p>
                <h3 className="mt-5 text-sm font-bold text-slate-900">Key points</h3>
                <ul className="mt-2 space-y-1.5">
                  {activeLesson.keyPoints.map((point) => (
                    <li key={point} className="flex items-start gap-2 text-sm text-slate-600">
                      <span className="mt-0.5 text-violet-600" aria-hidden="true">✓</span>
                      {point}
                    </li>
                  ))}
                </ul>
                <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
                  <button
                    type="button"
                    disabled={activeIndex === 0}
                    onClick={() => setActiveLessonId(course.lessons[activeIndex - 1].id)}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    ← Previous lesson
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleLesson(course.id, activeLesson.id)}
                    aria-pressed={done}
                    className={`rounded-lg px-4 py-2 text-sm font-semibold shadow-sm transition ${
                      done ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'bg-violet-600 text-white hover:bg-violet-700'
                    }`}
                  >
                    {done ? '✓ Completed — mark as not done' : 'Mark lesson complete'}
                  </button>
                  {activeIndex < course.lessons.length - 1 && (
                    <button
                      type="button"
                      onClick={() => setActiveLessonId(course.lessons[activeIndex + 1].id)}
                      className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
                    >
                      Next lesson →
                    </button>
                  )}
                  {activeIndex === course.lessons.length - 1 && (
                    <button
                      type="button"
                      onClick={() => setTab('quiz')}
                      className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
                    >
                      Take the final quiz →
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
