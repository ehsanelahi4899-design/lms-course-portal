import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { courses, getCourse } from '../../../../lib/data';
import { LearnView } from '../../../../components/LearnView';

/** Only the six real courses exist — any other slug is a genuine 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return courses.map((c) => ({ id: c.id }));
}

export default async function LearnPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const course = getCourse(id);
  if (!course) notFound();
  // LearnView reads ?tab=quiz via useSearchParams, so this page stays
  // fully static and unknown slugs return a real 404.
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Loading lesson player…</p>}>
      <LearnView course={course} />
    </Suspense>
  );
}
