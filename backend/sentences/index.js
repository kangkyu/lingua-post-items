import prisma from '../lib/prisma.js';
import { publicUserSelect, publicName } from '../lib/public-user.js';
import { authenticateUser } from '../auth/middleware.js';
import { findOrCreatePassage } from '../lib/passages.js';
import { LIMITS, tooLong } from '../lib/limits.js';
import { toThreads, countNits } from '../lib/versions.js';

/**
 * GET /sentences  -- every sentence with the current version of each
 *                    rendering, most recently active first.
 * POST /sentences -- add a sentence you love, with or without a translation
 *                    of your own to go with it.
 */
export default async function handler(req, res) {
  if (req.method === 'GET') return list(res);
  if (req.method === 'POST') return create(req, res);

  res.writeHead(405, { 'Content-Type': 'application/json', 'Allow': 'GET, POST' });
  res.end(JSON.stringify({ error: 'Method not allowed' }));
}

async function list(res) {
  try {
    const passages = await prisma.passage.findMany({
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

    const sentences = passages.map((passage) => ({
      id: passage.id,
      text: passage.text,
      context: passage.context,
      sourceName: passage.work.title,
      sourceLanguage: passage.work.language,
      lastActivityAt: new Date(Math.max(
        passage.createdAt, ...passage.translations.map((t) => t.createdAt.getTime())
      )),
      renderings: toThreads(passage.translations).map((versions) => {
        const current = versions[versions.length - 1];
        return {
          translationId: current.id,
          translatorId: current.translatorId,
          createdBy: publicName(current.translator),
          targetLanguage: current.targetLanguage,
          text: current.text,
          createdAt: current.createdAt,
          version: versions.length,
          nitsCount: countNits(current),
        };
      }),
    })).sort((a, b) => b.lastActivityAt - a.lastActivityAt || b.id - a.id);

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(sentences));
  } catch (error) {
    console.error('Error fetching sentences:', error);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Failed to fetch sentences' }));
  }
}

async function create(req, res) {
  const authResult = await authenticateUser(req);
  if (authResult.error) {
    res.writeHead(authResult.statusCode, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ error: authResult.error }));
  }

  const { originalText, sourceLanguage, sourceName, context } = req.body || {};
  if (!originalText?.trim() || !sourceLanguage?.trim()) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ error: 'originalText and sourceLanguage are required' }));
  }
  const lengthError = tooLong([
    ['The sentence', originalText, LIMITS.text],
    ['The source', sourceName, LIMITS.sourceName],
    ['The context', context, LIMITS.context],
    ['The language', sourceLanguage, LIMITS.language],
  ]);
  if (lengthError) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ error: lengthError }));
  }

  try {
    const passage = await findOrCreatePassage({
      originalText: originalText.trim(), sourceLanguage: sourceLanguage.trim(), sourceName, context,
    });
    res.writeHead(201, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ id: passage.id }));
  } catch (error) {
    console.error('Error creating sentence:', error);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Failed to create sentence' }));
  }
}
