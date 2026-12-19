import { describe, it, expect } from 'vitest';
import { toThreads, latestVersions, countNits } from '../lib/versions.js';

const t = (id, translatorId, day, extra = {}) => ({
  id, translatorId, passageId: 1, targetLanguage: 'ko',
  createdAt: new Date(`2026-01-0${day}`), ...extra,
});

describe('versions', () => {
  it('threads one translator\'s versions in order, whatever order they arrive in', () => {
    const threads = toThreads([t(3, 7, 3), t(2, 8, 2), t(1, 7, 1)]);
    expect(threads.map((v) => v.map((x) => x.id))).toEqual([[1, 3], [2]]);
  });

  it('keeps languages and passages apart', () => {
    const list = [t(1, 7, 1), t(2, 7, 2, { targetLanguage: 'es' }), t(3, 7, 3, { passageId: 2 })];
    expect(toThreads(list)).toHaveLength(3);
  });

  it('returns only the current version, in the order threads began', () => {
    expect(latestVersions([t(1, 7, 1), t(2, 8, 2), t(3, 7, 3)]).map((x) => x.id)).toEqual([3, 2]);
  });

  it('does not count the translator\'s own replies as nitpicks', () => {
    expect(countNits(t(1, 7, 1, { comments: [{ userId: 7 }, { userId: 8 }] }))).toBe(1);
  });
});
