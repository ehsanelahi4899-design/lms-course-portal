'use client';

import Link from 'next/link';
import { courses } from '../../lib/data';
import { CourseCard } from '../../components/CourseCard';
import { useProgress } from '../../components/ProgressProvider';

export default function BookmarksPage() {
  const { state, progressFor, toggleBookmark, isBookmarked } = useProgress();
  const bookmarked = courses.filter((c) => state.bookmarks.includes(c.id));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My bookmarks</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          {bookmarked.length === 0
            ? 'Courses you save will appear here.'
            : `${bookmarked.length} saved course${bookmarked.length === 1 ? '' : 's'} — pick one up where you left off.`}
        </p>
      </div>

      {bookmarked.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-xl text-amber-500" aria-hidden="true">
            ☆
          </span>
          <h2 className="mt-4 text-base font-semibold text-slate-900">No bookmarks yet</h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">Save courses from the catalogue to build a shortlist of what to learn next.</p>
          <Link href="/" className="mt-5 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700">
            Browse the catalogue
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {bookmarked.map((course) => (
            <CourseCard key={course.id} course={course} progress={progressFor(course.id)} bookmarked={isBookmarked(course.id)} onToggleBookmark={toggleBookmark} />
          ))}
        </div>
      )}
    </div>
  );
}
