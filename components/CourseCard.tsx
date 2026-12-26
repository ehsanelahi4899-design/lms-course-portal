import Link from 'next/link';
import { memo } from 'react';
import type { Course } from '../lib/types';
import { ProgressBar } from './ProgressBar';

export function formatDuration(hours: number): string {
  return `${hours}h`;
}

export function Stars({ rating }: { rating: number }) {
  const full = Math.round(rating);
  return (
    <span className="text-sm tracking-tight text-amber-500" aria-label={`Rated ${rating} out of 5`}>
      {'★'.repeat(full)}
      {'☆'.repeat(5 - full)}
      <span className="ml-1 font-semibold text-slate-700">{rating.toFixed(1)}</span>
    </span>
  );
}

/**
 * Memoised: the catalogue re-renders on every search keystroke and filter
 * change, and without this every card re-rendered with it even though its
 * course, progress and bookmark state were unchanged. All props are stable
 * between those renders (course objects come from the loaded catalogue,
 * toggleBookmark is a useCallback in ProgressProvider), so memo lets
 * unchanged cards skip the work — typing and bookmark toggles now only
 * re-render the cards that actually changed.
 */
export const CourseCard = memo(function CourseCard({
  course,
  progress,
  bookmarked,
  onToggleBookmark,
}: {
  course: Course;
  progress: number;
  bookmarked: boolean;
  onToggleBookmark: (courseId: string) => void;
}) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg">
      <Link href={`/courses/${course.id}`} className="block" aria-label={`${course.title} — view course`}>
        <div className="relative flex h-36 items-end p-4" style={{ background: `linear-gradient(135deg, ${course.accent} 0%, #0f172a 130%)` }}>
          <span className="absolute right-3 top-3 rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white backdrop-blur">
            {course.category}
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-white/70">{course.level}</p>
            <h3 className="mt-1 text-lg font-bold leading-snug text-white">{course.title}</h3>
          </div>
        </div>
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-sm leading-relaxed text-slate-600">{course.tagline}</p>
        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <Stars rating={course.rating} />
          <span>{course.students.toLocaleString('en-IE')} students</span>
          <span>{formatDuration(course.durationHours)} · {course.lessons.length} lessons</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {course.skills.slice(0, 3).map((skill) => (
            <span key={skill} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
              {skill}
            </span>
          ))}
        </div>
        {progress > 0 && (
          <div className="mt-4">
            <ProgressBar value={progress} />
          </div>
        )}
        <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4">
          <Link
            href={`/courses/${course.id}`}
            className="flex-1 rounded-lg bg-violet-600 px-4 py-2 text-center text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
          >
            {progress > 0 ? 'Continue learning' : 'View course'}
          </Link>
          <button
            type="button"
            onClick={() => onToggleBookmark(course.id)}
            aria-pressed={bookmarked}
            aria-label={bookmarked ? `Remove ${course.title} from bookmarks` : `Bookmark ${course.title}`}
            className={`rounded-lg border px-3 py-2 text-sm font-semibold transition ${
              bookmarked ? 'border-amber-300 bg-amber-50 text-amber-600' : 'border-slate-300 bg-white text-slate-500 hover:bg-slate-50'
            }`}
          >
            {bookmarked ? '★ Saved' : '☆ Save'}
          </button>
        </div>
      </div>
    </article>
  );
});
