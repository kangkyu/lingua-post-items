import prisma from './prisma.js';

/**
 * Find the passage for a source text, creating the work and the passage if
 * this is the first time anyone has entered it.
 */
export async function findOrCreatePassage({ originalText, sourceLanguage, sourceName, context, chapter, pageNumber }) {
  const title = (sourceName || '').trim() || 'Untitled';
  const language = sourceLanguage || 'en';

  const work = await prisma.work.upsert({
    where: { title_language: { title, language } },
    update: {},
    create: { title, language },
  });

  const existing = await prisma.passage.findFirst({
    where: { workId: work.id, text: originalText },
  });
  if (existing) return existing;

  const last = await prisma.passage.findFirst({
    where: { workId: work.id },
    orderBy: { position: 'desc' },
    select: { position: true },
  });

  return prisma.passage.create({
    data: {
      workId: work.id,
      text: originalText,
      position: (last?.position ?? 0) + 1,
      context: context || null,
      chapter: chapter || null,
      pageNumber: pageNumber ? parseInt(pageNumber) : null,
    },
  });
}
