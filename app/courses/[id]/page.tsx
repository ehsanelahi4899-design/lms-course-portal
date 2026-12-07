import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { courses, getCourse } from '../../../lib/data';
import { CourseDetail } from '../../../components/CourseDetail';

/** Only the six real courses exist — any other slug is a genuine 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return courses.map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const course = getCourse(id);
  if (!course) return { title: 'Course not found — LearnSphere' };
  return {
    title: `${course.title} — LearnSphere`,
    description: course.tagline,
  };
}

export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const course = getCourse(id);
  if (!course) notFound();
  return <CourseDetail course={course} />;
}
