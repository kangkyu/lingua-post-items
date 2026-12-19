import prisma from '../lib/prisma.js';
import { reply } from '../lib/respond.js';

/**
 * GET /translations/random?targetLanguage=ko
 *
 * { translationId }: the id of one translation, picked at random from all of
 * them (every version counts), or null when there are none.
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
      select: { id: true },
    });
    reply(res, 200, { translationId: pick?.id ?? null });
  } catch (error) {
    console.error('Error picking a random translation:', error);
    reply(res, 500, { error: 'Failed to pick a translation' });
  }
}
