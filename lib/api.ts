import { courses, getCourse } from './data';
import type { Course } from './types';

/**
 * Simulated async API layer.
 *
 * Mirrors the pattern in the sister project (shop-admin-dashboard): realistic
 * latency, occasional transient failures, and a retry helper — so the UI
 * exercises real loading / error / retry states instead of synchronous data.
 */

const LATENCY_MIN = 350;
const LATENCY_MAX = 900;
const FAILURE_RATE = 0.1;

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const latency = () => LATENCY_MIN + Math.random() * (LATENCY_MAX - LATENCY_MIN);

export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function maybeFail(): void {
  if (Math.random() < FAILURE_RATE) {
    throw new ApiError('The course catalogue did not respond in time. Please try again.', 503);
  }
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export async function fetchCourses(): Promise<Course[]> {
  await delay(latency());
  maybeFail();
  return clone(courses);
}

export async function fetchCourse(id: string): Promise<Course> {
  await delay(latency());
  maybeFail();
  const course = getCourse(id);
  if (!course) throw new ApiError(`Course ${id} was not found.`, 404);
  return clone(course);
}

/**
 * Only transient failures are worth retrying: network-style errors, timeouts
 * (408), rate limits (429) and server errors (5xx). A 4xx such as the 404
 * from fetchCourse will fail the same way on every attempt, so retrying it
 * just makes the user wait through the latency and back-off for nothing.
 */
function isRetryable(error: unknown): boolean {
  if (!(error instanceof ApiError)) return true;
  return error.status === 408 || error.status === 429 || error.status >= 500;
}

export async function withRetry<T>(fn: () => Promise<T>, attempts = 3, baseDelayMs = 400): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (!isRetryable(error)) throw error;
      if (attempt < attempts - 1) await delay(baseDelayMs * 2 ** attempt);
    }
  }
  throw lastError;
}
