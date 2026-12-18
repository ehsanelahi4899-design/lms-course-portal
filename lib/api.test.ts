import { describe, expect, it, vi } from 'vitest';
import { ApiError, withRetry } from './api';

describe('withRetry', () => {
  it('retries a transient server error and returns the eventual success', async () => {
    const fn = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new ApiError('The course catalogue did not respond in time. Please try again.', 503))
      .mockResolvedValue('courses');

    await expect(withRetry(fn, 3, 0)).resolves.toBe('courses');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('does not retry a 404 — it would fail the same way every time', async () => {
    const notFound = new ApiError('Course missing was not found.', 404);
    const fn = vi.fn<() => Promise<string>>().mockRejectedValue(notFound);

    await expect(withRetry(fn, 3, 0)).rejects.toBe(notFound);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('gives up after the last attempt and throws that error', async () => {
    const fn = vi.fn<() => Promise<string>>().mockRejectedValue(new ApiError('Still down.', 503));

    await expect(withRetry(fn, 3, 0)).rejects.toThrow('Still down.');
    expect(fn).toHaveBeenCalledTimes(3);
  });
});
