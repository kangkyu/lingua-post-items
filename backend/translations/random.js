import prisma from '../lib/prisma.js';
import { reply } from '../lib/respond.js';

/**
 * GET /translations/random?targetLanguage=ko
 *
 * { translationId }: one translation picked at random from all of them, moved
 * on to the newest version of that person's translation, or null when there
 * are none. (A translation with more versions comes up a little more often.)
 *
 * One query, so one round trip to the database: `pick` is a random row, and
 * `newest` the latest of the rows that are versions of the same translation
 * (same passage, language and translator).
 */
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return reply(res, 405, { error: 'Method not allowed' });
  }

  const language = req.query.targetLanguage || null;

  try {
    // A tagged template: `language` is sent as a parameter, never pasted in.
    const [row] = await prisma.$queryRaw`
      SELECT newest.id
      FROM (
        SELECT passage_id, target_language, translator_id
        FROM translations
        WHERE ${language}::text IS NULL OR target_language = ${language}
        ORDER BY random()
        LIMIT 1
      ) AS pick
      CROSS JOIN LATERAL (
        SELECT t.id
        FROM translations t
        WHERE t.passage_id = pick.passage_id
          AND t.target_language = pick.target_language
          AND t.translator_id = pick.translator_id
        ORDER BY t.created_at DESC, t.id DESC
        LIMIT 1
      ) AS newest`;
    reply(res, 200, { translationId: row ? Number(row.id) : null });
  } catch (error) {
    console.error('Error picking a random translation:', error);
    reply(res, 500, { error: 'Failed to pick a translation' });
  }
}
