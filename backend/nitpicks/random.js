import prisma from '../lib/prisma.js';
import { authenticateUser } from '../auth/middleware.js';
import { critiqueCandidates } from '../lib/versions.js';
import { reply } from '../lib/respond.js';

/**
 * GET /nitpicks/random?targetLanguage=ko&skip=12,40
 *
 * { translationId } of a translation picked at random to critique, or null
 * when there is none left. Signed in, your own translations and the ones you
 * have already nitpicked are left out. Either way, those nobody has nitpicked
 * yet come first, and `skip` leaves out the ids listed.
 */
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return reply(res, 405, { error: 'Method not allowed' });
  }

  // Signing in is optional here, but a session that is sent must be valid.
  let user = null;
  if (req.headers.authorization) {
    const authResult = await authenticateUser(req);
    if (authResult.error) return reply(res, authResult.statusCode, { error: authResult.error });
    user = authResult.user;
  }

  const { targetLanguage, skip } = req.query;
  const skippedIds = new Set((skip || '').split(',').filter(Boolean).map(Number));

  try {
    const translations = await prisma.translation.findMany({
      where: targetLanguage ? { targetLanguage } : {},
      select: {
        id: true, passageId: true, translatorId: true, targetLanguage: true, createdAt: true,
        comments: { select: { userId: true } },
      },
    });

    const candidates = critiqueCandidates(translations, user?.id ?? null, skippedIds);
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    reply(res, 200, { translationId: pick ? pick.id : null });
  } catch (error) {
    console.error('Error picking a translation to critique:', error);
    reply(res, 500, { error: 'Failed to pick a translation' });
  }
}
