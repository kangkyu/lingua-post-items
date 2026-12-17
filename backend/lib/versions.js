import { publicName } from './public-user.js';

/**
 * Translating the same passage into the same language again is a new version
 * of your rendering, not a second opinion. There is no version column: a
 * thread is one translator's translations of one passage in one language, in
 * the order they were written.
 */

const translatorIdOf = (translation) => translation.translatorId ?? translation.translator?.id;

const byAge = (a, b) => new Date(a.createdAt) - new Date(b.createdAt) || a.id - b.id;

/** Group translations into threads, oldest thread first, versions in order. */
export function toThreads(translations) {
  const threads = new Map();
  for (const translation of [...translations].sort(byAge)) {
    const key = JSON.stringify([
      translation.passageId, translation.targetLanguage, translatorIdOf(translation),
    ]);
    if (!threads.has(key)) threads.set(key, []);
    threads.get(key).push(translation);
  }
  return [...threads.values()];
}

/** Only the current version of each rendering, in the order threads began. */
export const latestVersions = (translations) =>
  toThreads(translations).map((versions) => versions[versions.length - 1]);

/** A nitpick is a comment from someone other than the translator. */
export const countNits = (translation) =>
  (translation.comments || []).filter((c) => c.userId !== translatorIdOf(translation)).length;

/**
 * Translations `userId` could critique next: current versions by other people
 * that they have not commented on. Those nobody has critiqued come first --
 * the others are only offered once there are none of those left.
 */
export function critiqueCandidates(translations, userId, skippedIds = new Set()) {
  const open = latestVersions(translations).filter((t) =>
    translatorIdOf(t) !== userId
    && !skippedIds.has(t.id)
    && !(t.comments || []).some((c) => c.userId === userId));
  const untouched = open.filter((t) => countNits(t) === 0);
  return untouched.length > 0 ? untouched : open;
}

/** A thread as the client shows it. Needs `translator` and `comments` loaded. */
export const serializeThread = (versions) => ({
  translatorId: versions[0].translatorId,
  createdBy: publicName(versions[0].translator),
  targetLanguage: versions[0].targetLanguage,
  versions: versions.map((version) => ({
    id: version.id,
    text: version.text,
    createdAt: version.createdAt,
    nitsCount: countNits(version),
  })),
});
