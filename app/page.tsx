'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchCourses, withRetry } from '../lib/api';
import { CATEGORIES, LEVELS } from '../lib/data';
import { filterCourses } from '../lib/progress';
import type { Course } from '../lib/types';
import { CourseCard } from '../components/CourseCard';
import { useProgress } from '../components/ProgressProvider';

function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

function CatalogueSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3" aria-label="Loading courses">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="skeleton-shimmer h-36 w-full" />
          <div className="space-y-3 p-5">
            <div className="skeleton-shimmer h-5 w-3/4 rounded" />
            <div className="skeleton-shimmer h-4 w-full rounded" />
            <div className="skeleton-shimmer h-4 w-1/2 rounded" />
            <div className="skeleton-shimmer h-9 w-full rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  const { progressFor, toggleBookmark, isBookmarked, state } = useProgress();
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, 300);
  const [category, setCategory] = useState('All');
  const [level, setLevel] = useState('All');
  const [maxDuration, setMaxDuration] = useState<number | null>(null);
  const [minRating, setMinRating] = useState(0);
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);

  // Guards overlapping loads: the simulated API takes 350–900 ms per attempt
  // (plus retry back-off), so a second Retry click — or a remount — can leave
  // an earlier request resolving last. Only the newest load may touch state,
  // so a stale success can't clear a real error and a stale failure can't
  // wipe out a catalogue that already loaded.
  const loadSeq = useRef(0);
  const load = useCallback(async () => {
    const seq = ++loadSeq.current;
    setLoading(true);
    setError(null);
    try {
      const data = await withRetry(fetchCourses);
      if (loadSeq.current !== seq) return; // superseded by a newer load
      setCourses(data);
    } catch (err) {
      if (loadSeq.current !== seq) return; // superseded by a newer load
      setError(err instanceof Error ? err.message : 'Could not load the catalogue.');
    } finally {
      if (loadSeq.current === seq) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (!courses) return [];
    const base = filterCourses(courses, { query: debouncedQuery, category, level, maxDurationHours: maxDuration, minRating });
    return bookmarkedOnly ? base.filter((c) => state.bookmarks.includes(c.id)) : base;
  }, [courses, debouncedQuery, category, level, maxDuration, minRating, bookmarkedOnly, state.bookmarks]);

  const recentCourses = useMemo(() => {
    if (!courses) return [];
    return state.recentlyViewed.map((id) => courses.find((c) => c.id === id)).filter((c): c is Course => Boolean(c));
  }, [courses, state.recentlyViewed]);

  const inProgress = useMemo(() => {
    if (!courses) return 0;
    return courses.filter((c) => {
      const p = progressFor(c.id);
      return p > 0 && p < 100;
    }).length;
  }, [courses, progressFor]);

  const clearFilters = () => {
    setQuery('');
    setCategory('All');
    setLevel('All');
    setMaxDuration(null);
    setMinRating(0);
    setBookmarkedOnly(false);
  };

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="overflow-hidden rounded-3xl bg-slate-900 px-6 py-10 text-white sm:px-10" aria-label="Welcome">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-300">LearnSphere · Student portal</p>
          <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">Learn by building. Prove it with a certificate.</h1>
          <p className="mt-3 text-base leading-relaxed text-slate-300">
            Hands-on courses in React, TypeScript, Next.js and machine learning — with lesson tracking, timed quizzes and a certificate when you finish.
          </p>
          <p className="mt-4 text-sm font-medium text-slate-300">
            {inProgress > 0 ? `You have ${inProgress} course${inProgress > 1 ? 's' : ''} in progress — keep going.` : 'Pick a course below to get started.'}
          </p>
        </div>
      </section>

      {/* Recently viewed */}
      {recentCourses.length > 0 && (
        <section aria-label="Recently viewed">
          <h2 className="text-lg font-bold text-slate-900">Recently viewed</h2>
          <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
            {recentCourses.map((course) => (
              <Link
                key={course.id}
                href={`/courses/${course.id}`}
                className="flex shrink-0 items-center gap-3 rounded-xl border border-slate-200 bg-white py-2.5 pl-2.5 pr-4 shadow-sm transition hover:shadow-md"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-lg text-sm font-bold text-white" style={{ background: course.accent }} aria-hidden="true">
                  {course.title.slice(0, 2).toUpperCase()}
                </span>
                <span>
                  <span className="block max-w-56 truncate text-sm font-semibold text-slate-900">{course.title}</span>
                  <span className="text-xs text-slate-500">{progressFor(course.id)}% complete</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Search + filters */}
      <section aria-label="Search and filter courses">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-64 flex-1">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true">
              ⌕
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search courses, topics or skills…"
              aria-label="Search courses"
              className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
            />
          </div>
          <label className="sr-only" htmlFor="filter-category">
            Category
          </label>
          <select id="filter-category" value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-medium text-slate-700 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100">
            <option value="All">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="filter-level">
            Level
          </label>
          <select id="filter-level" value={level} onChange={(e) => setLevel(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-medium text-slate-700 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100">
            <option value="All">All levels</option>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="filter-duration">
            Maximum duration
          </label>
          <select
            id="filter-duration"
            value={maxDuration === null ? 'any' : String(maxDuration)}
            onChange={(e) => setMaxDuration(e.target.value === 'any' ? null : Number(e.target.value))}
            className="rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-medium text-slate-700 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
          >
            <option value="any">Any length</option>
            <option value="8">Up to 8 hours</option>
            <option value="10">Up to 10 hours</option>
            <option value="12">Up to 12 hours</option>
          </select>
          <label className="sr-only" htmlFor="filter-rating">
            Minimum rating
          </label>
          <select id="filter-rating" value={String(minRating)} onChange={(e) => setMinRating(Number(e.target.value))} className="rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-medium text-slate-700 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100">
            <option value="0">Any rating</option>
            <option value="4.5">4.5★ &amp; up</option>
            <option value="4.7">4.7★ &amp; up</option>
            <option value="4.8">4.8★ &amp; up</option>
          </select>
          <button
            type="button"
            aria-pressed={bookmarkedOnly}
            onClick={() => setBookmarkedOnly((v) => !v)}
            className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${bookmarkedOnly ? 'border-amber-400 bg-amber-50 text-amber-700' : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'}`}
          >
            ★ Bookmarked only
          </button>
        </div>
      </section>

      {/* Results */}
      {loading ? (
        <CatalogueSkeleton />
      ) : error ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 px-6 py-14 text-center" role="alert">
          <h2 className="text-base font-semibold text-rose-900">Couldn’t load the catalogue</h2>
          <p className="mt-1 max-w-md text-sm text-rose-700">{error}</p>
          <button type="button" onClick={load} className="mt-5 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700">
            Retry
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <h2 className="text-base font-semibold text-slate-900">No courses match your filters</h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">Try a different search term, or clear the filters to see the full catalogue.</p>
          <button type="button" onClick={clearFilters} className="mt-5 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700">
            Clear all filters
          </button>
        </div>
      ) : (
        <>
          <p className="text-sm text-slate-500" aria-live="polite">
            {filtered.length} course{filtered.length === 1 ? '' : 's'}
          </p>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((course) => (
              <CourseCard key={course.id} course={course} progress={progressFor(course.id)} bookmarked={isBookmarked(course.id)} onToggleBookmark={toggleBookmark} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
