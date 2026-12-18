import prisma from '../lib/prisma.js';
import { publicUserSelect } from '../lib/public-user.js';
import { toThreads, serializeThread } from '../lib/versions.js';
import { authenticateUser } from '../auth/middleware.js';
import { isAdmin } from '../lib/admins.js';
import { reply } from '../lib/respond.js';

/**
 * GET /sentences/:id -- one sentence and every rendering of it, each with its
 * full version history. Nitpicks are loaded per version from
 * /comments/translation/:translationId.
 *
 * DELETE /sentences/:id -- the sentence and every translation of it. Admins
 * only, since a sentence is shared by everyone who translated it.
 */
export default async function handler(req, res) {
  if (req.method === 'DELETE') return deleteSentence(req, res);
  if (req.method !== 'GET') {
    res.writeHead(405, { 'Content-Type': 'application/json', 'Allow': 'GET, DELETE' });
    return res.end(JSON.stringify({ error: 'Method not allowed' }));
  }

  const id = Number(req.query.id);

  try {
    const passage = Number.isInteger(id) && await prisma.passage.findUnique({
      where: { id },
      include: {
        work: true,
        translations: {
          include: {
            translator: { select: publicUserSelect },
            comments: { select: { userId: true } },
          },
        },
      },
    });

    if (!passage) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: 'Sentence not found' }));
    }

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      id: passage.id,
      text: passage.text,
      context: passage.context,
      chapter: passage.chapter,
      pageNumber: passage.pageNumber,
      workId: passage.workId,
      sourceName: passage.work.title,
      sourceLanguage: passage.work.language,
      threads: toThreads(passage.translations).map(serializeThread),
    }));
  } catch (error) {
    console.error('Error fetching sentence:', error);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Failed to fetch sentence' }));
  }
}

async function deleteSentence(req, res) {
  const authResult = await authenticateUser(req);
  if (authResult.error) return reply(res, authResult.statusCode, { error: authResult.error });
  if (!isAdmin(authResult.user)) return reply(res, 403, { error: 'Only admins can delete sentences' });

  try {
    const passage = await prisma.passage.findUnique({ where: { id: Number(req.query.id) || 0 } });
    if (!passage) return reply(res, 404, { error: 'Sentence not found' });

    await prisma.passage.delete({ where: { id: passage.id } });
    // A book with nothing left in it would still be listed on the Read page.
    await prisma.work.deleteMany({ where: { id: passage.workId, passages: { none: {} } } });
    reply(res, 200, { deleted: passage.id });
  } catch (error) {
    console.error('Error deleting sentence:', error);
    reply(res, 500, { error: 'Failed to delete sentence' });
  }
}
