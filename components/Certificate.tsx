'use client';

import type { Course } from '../lib/types';

/** Certificate-style completion screen shown when a course reaches 100%. */
export function Certificate({ course, studentName }: { course: Course; studentName: string }) {
  return (
    <section className="overflow-hidden rounded-2xl border-4 border-double border-amber-400 bg-gradient-to-br from-amber-50 via-white to-violet-50 p-8 text-center shadow-sm" aria-label="Certificate of completion">
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-amber-600">LearnSphere · Certificate of Completion</p>
      <p className="mt-6 text-sm text-slate-500">This certifies that</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">{studentName}</p>
      <p className="mt-4 text-sm text-slate-500">has successfully completed</p>
      <p className="mt-1 text-xl font-bold text-violet-700">{course.title}</p>
      <p className="mt-3 text-sm text-slate-600">
        {course.lessons.length} lessons · {course.durationHours} hours · Instructor: {course.instructor}
      </p>
      <p className="mt-2 text-xs text-slate-400">
        Completed on {new Date().toLocaleDateString('en-IE', { day: 'numeric', month: 'long', year: 'numeric' })}
      </p>
      <button
        type="button"
        onClick={() => window.print()}
        className="mt-6 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 print:hidden"
      >
        Print certificate
      </button>
    </section>
  );
}
