import prisma from '../lib/prisma.js';
import { latestVersions } from '../lib/versions.js';
import { reply } from '../lib/respond.js';

/**
 * GET /translations/random?targetLanguage=ko
 *
 * { translationId } of any translation on the site, picked at random, or null
 * when there is none. Each translation counts once, as its newest version.
 * `targetLanguage` keeps to one language.
 */
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return reply(res, 405, { error: 'Method not allowed' });
  }

  const { targetLanguage } = req.query;

  try {
    const translations = await prisma.translation.findMany({
      where: targetLanguage ? { targetLanguage } : {},
      select: { id: true, passageId: true, translatorId: true, targetLanguage: true, createdAt: true },
    });

    const choices = latestVersions(translations);
    const pick = choices[Math.floor(Math.random() * choices.length)];
    reply(res, 200, { translationId: pick ? pick.id : null });
  } catch (error) {
    console.error('Error picking a random translation:', error);
    reply(res, 500, { error: 'Failed to pick a translation' });
  }
}
