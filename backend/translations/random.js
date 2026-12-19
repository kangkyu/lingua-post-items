import prisma from '../lib/prisma.js';
import { reply } from '../lib/respond.js';

/**
 * GET /translations/random?targetLanguage=ko
 *
 * { translationId }: one translation id picked at random from all of them,
 * moved on to the newest version of that person's translation, or null when
 * there are none. (A translation with more versions comes up a little more
 * often.)
 */
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return reply(res, 405, { error: 'Method not allowed' });
  }

  const where = req.query.targetLanguage ? { targetLanguage: req.query.targetLanguage } : {};

  try {
    const count = await prisma.translation.count({ where });
    if (count === 0) return reply(res, 200, { translationId: null });

    const pick = await prisma.translation.findFirst({
      where,
      orderBy: { id: 'asc' },
      skip: Math.floor(Math.random() * count),
      select: { passageId: true, targetLanguage: true, translatorId: true },
    });
    if (!pick) return reply(res, 200, { translationId: null });

    // Versions are the same translator's translations of the same passage
    // into the same language; the newest is the one written last.
    const newest = await prisma.translation.findFirst({
      where: pick,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: { id: true },
    });
    reply(res, 200, { translationId: newest.id });
  } catch (error) {
    console.error('Error picking a random translation:', error);
    reply(res, 500, { error: 'Failed to pick a translation' });
  }
}
