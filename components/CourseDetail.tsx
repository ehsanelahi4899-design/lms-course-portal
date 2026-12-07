'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { bestAttempt } from '../lib/progress';
import type { Course } from '../lib/types';
import { Certificate } from './Certificate';
import { useProgress } from './ProgressProvider';
import { ProgressBar } from './ProgressBar';
import { Stars } from './CourseCard';

/** Course overview: syllabus, instructor, quiz preview, progress, certificate. */
export function CourseDetail({ course }: { course: Course }) {
  const { progressFor, toggleBookmark, isBookmarked, recordView, state, isLessonDone } = useProgress();
  const progress = progressFor(course.id);
  const bookmarked = isBookmarked(course.id);
  const best = bestAttempt(state.quizAttempts, course.id);
  const totalMinutes = course.lessons.reduce((sum, l) => sum + l.durationMin, 0);

  useEffect(() => {
    recordView(course.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course.id]);

  return (
    <div className="space-y-8">
      <Link href="/" className="text-sm font-medium text-violet-700 transition hover:text-violet-900">
        ← Back to catalogue
      </Link>

      <section className="overflow-hidden rounded-3xl text-white shadow-sm" style={{ background: `linear-gradient(135deg, ${course.accent} 0%, #0f172a 140%)` }}>
        <div className="px-6 py-10 sm:px-10">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wide backdrop-blur">{course.category}</span>
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wide backdrop-blur">{course.level}</span>
          </div>
          <h1 className="mt-4 max-w-2xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{course.title}</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-white/85">{course.description}</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/85">
            <Stars rating={course.rating} />
            <span>{course.students.toLocaleString('en-IE')} students</span>
            <span>{course.durationHours} hours · {course.lessons.length} lessons · {totalMinutes} min of lessons</span>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={`/courses/${course.id}/learn`}
              className="rounded-lg bg-white px-5 py-2.5 text-sm font-bold text-slate-900 shadow-sm transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {progress > 0 ? 'Continue learning' : 'Start learning'} →
            </Link>
            <button
              type="button"
              onClick={() => toggleBookmark(course.id)}
              aria-pressed={bookmarked}
              className={`rounded-lg border px-4 py-2.5 text-sm font-semibold transition ${bookmarked ? 'border-amber-300 bg-amber-400/20 text-amber-200' : 'border-white/40 bg-white/10 text-white hover:bg-white/20'}`}
            >
              {bookmarked ? '★ Bookmarked' : '☆ Bookmark course'}
            </button>
          </div>
        </div>
      </section>

      {progress === 100 && (
        <Certificate course={course} studentName="Ehsan Elahi" />
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" aria-label="Course syllabus">
            <h2 className="text-lg font-bold text-slate-900">What you’ll learn</h2>
            <ol className="mt-4 space-y-3">
              {course.lessons.map((lesson, i) => (
                <li key={lesson.id} className="flex items-start gap-3">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${isLessonDone(course.id, lesson.id) ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-600'}`} aria-hidden="true">
                    {isLessonDone(course.id, lesson.id) ? '✓' : i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900">{lesson.title}</p>
                    <p className="text-xs text-slate-500">{lesson.durationMin} min</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" aria-label="Final quiz">
            <h2 className="text-lg font-bold text-slate-900">{course.quiz.title}</h2>
            <p className="mt-1 text-sm text-slate-600">
              {course.quiz.questions.length} questions · {Math.round(course.quiz.timeLimitSec / 60)} min · pass mark {course.quiz.passMarkPct}%
            </p>
            {best && (
              <p className={`mt-2 text-sm font-semibold ${best.passed ? 'text-emerald-700' : 'text-rose-700'}`}>
                Best attempt so far: {best.scorePct}% ({best.correctCount}/{best.totalCount}) — {best.passed ? 'passed' : 'not passed yet'}
              </p>
            )}
            <Link href={`/courses/${course.id}/learn?tab=quiz`} className="mt-4 inline-block rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700">
              Take the quiz
            </Link>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" aria-label="Your progress">
            <h2 className="text-base font-bold text-slate-900">Your progress</h2>
            <div className="mt-3">
              <ProgressBar value={progress} />
            </div>
            <p className="mt-3 text-sm text-slate-600">
              {course.lessons.filter((l) => isLessonDone(course.id, l.id)).length} of {course.lessons.length} lessons complete
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" aria-label="Instructor">
            <h2 className="text-base font-bold text-slate-900">Instructor</h2>
            <div className="mt-3 flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-600 text-base font-bold text-white" aria-hidden="true">
                EE
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900">{course.instructor}</p>
                <p className="text-xs text-slate-500">{course.instructorRole}</p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" aria-label="Skills covered">
            <h2 className="text-base font-bold text-slate-900">Skills you’ll gain</h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {course.skills.map((skill) => (
                <span key={skill} className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                  {skill}
                </span>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
