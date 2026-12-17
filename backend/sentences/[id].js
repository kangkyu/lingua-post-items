import prisma from '../lib/prisma.js';
import { publicUserSelect } from '../lib/public-user.js';
import { toThreads, serializeThread } from '../lib/versions.js';

/**
 * GET /sentences/:id -- one sentence and every rendering of it, each with its
 * full version history. Nitpicks are loaded per version from
 * /comments/translation/:translationId.
 */
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.writeHead(405, { 'Content-Type': 'application/json', 'Allow': 'GET' });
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
