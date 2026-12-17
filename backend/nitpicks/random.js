import prisma from '../lib/prisma.js';
import { publicUserSelect } from '../lib/public-user.js';
import { authenticateUser } from '../auth/middleware.js';
import { critiqueCandidates, serializeThread } from '../lib/versions.js';

/**
 * GET /nitpicks/random?targetLanguage=ko&skip=12,40
 *
 * Someone else's translation, picked at random, for the signed-in user to
 * critique. `nitpick` is null when there is nothing left to offer.
 */
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.writeHead(405, { 'Content-Type': 'application/json', 'Allow': 'GET' });
    return res.end(JSON.stringify({ error: 'Method not allowed' }));
  }

  const authResult = await authenticateUser(req);
  if (authResult.error) {
    res.writeHead(authResult.statusCode, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ error: authResult.error }));
  }
  const user = authResult.user;

  const { targetLanguage, skip } = req.query;
  const skippedIds = new Set((skip || '').split(',').filter(Boolean).map(Number));

  try {
    const translations = await prisma.translation.findMany({
      select: {
        id: true, passageId: true, translatorId: true, targetLanguage: true, createdAt: true,
        comments: { select: { userId: true } },
      },
    });

    const languages = [...new Set(
      translations.filter((t) => t.translatorId !== user.id).map((t) => t.targetLanguage)
    )].sort();

    const candidates = critiqueCandidates(
      targetLanguage ? translations.filter((t) => t.targetLanguage === targetLanguage) : translations,
      user.id,
      skippedIds
    );
    const pick = candidates[Math.floor(Math.random() * candidates.length)];

    let nitpick = null;
    if (pick) {
      const passage = await prisma.passage.findUnique({
        where: { id: pick.passageId },
        include: {
          work: true,
          translations: {
            where: { translatorId: pick.translatorId, targetLanguage: pick.targetLanguage },
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
            include: {
              translator: { select: publicUserSelect },
              comments: { select: { userId: true } },
            },
          },
        },
      });
      nitpick = {
        translationId: pick.id,
        sentence: {
          id: passage.id,
          text: passage.text,
          context: passage.context,
          sourceName: passage.work.title,
          sourceLanguage: passage.work.language,
        },
        thread: serializeThread(passage.translations),
      };
    }

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ languages, nitpick }));
  } catch (error) {
    console.error('Error picking a translation to critique:', error);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Failed to pick a translation' }));
  }
}
