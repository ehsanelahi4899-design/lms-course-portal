import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white px-6 py-20 text-center shadow-sm">
      <p className="text-6xl font-bold tracking-tight text-violet-600">404</p>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">This lesson doesn’t exist</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
        The page you’re looking for was moved, removed, or never existed. Head back to the catalogue to find your next course.
      </p>
      <Link href="/" className="mt-6 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700">
        Back to the catalogue
      </Link>
    </div>
  );
}
