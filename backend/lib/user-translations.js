import prisma from './prisma.js';
import { toThreads, countNits } from './versions.js';

/**
 * Everything one person has translated, newest first: one entry per
 * rendering, showing its current version.
 */
export async function listUserTranslations(userId) {
  const translations = await prisma.translation.findMany({
    where: { translatorId: userId },
    include: {
      passage: { include: { work: true } },
      comments: { select: { userId: true } },
    },
  });

  return toThreads(translations)
    .map((versions) => {
      const current = versions[versions.length - 1];
      return {
        id: current.id,
        originalText: current.passage.text,
        sourceName: current.passage.work.title,
        sourceLanguage: current.passage.work.language,
        translatedText: current.text,
        targetLanguage: current.targetLanguage,
        version: versions.length,
        nitsCount: countNits(current),
        createdAt: current.createdAt,
      };
    })
    .sort((a, b) => b.createdAt - a.createdAt);
}
