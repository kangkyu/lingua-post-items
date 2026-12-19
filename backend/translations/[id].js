import prisma from '../lib/prisma.js';
import { publicUserSelect, publicName } from '../lib/public-user.js';
import { authenticateUser } from '../auth/middleware.js';
import { translationInclude, serializeTranslation } from '../lib/serialize.js';
import { toThreads, serializeThread } from '../lib/versions.js';
import { isAdmin } from '../lib/admins.js';
import { LIMITS, tooLong } from '../lib/limits.js';
import { reply } from '../lib/respond.js';

export default async function handler(req, res) {
  const { id } = req.query;

  if (req.method === 'GET') {
    // Not a whole number, like /translations/abc: no such translation.
    if (!/^\d+$/.test(id)) return reply(res, 404, { error: 'Translation not found' });

    try {
      const translation = await prisma.translation.findUnique({
        where: { id: parseInt(id) },
        include: translationInclude,
      });

      if (!translation) return reply(res, 404, { error: 'Translation not found' });

      // This id is one version of one person's rendering. Send the whole
      // thread with it, and point at everyone else's without their text.
      const threads = toThreads(await prisma.translation.findMany({
        where: { passageId: translation.passageId },
        include: {
          translator: { select: publicUserSelect },
          comments: { select: { userId: true } },
        },
      }));
      const thread = threads.find((versions) => versions.some((v) => v.id === translation.id));

      // Build the whole reply before sending anything: if building it fails,
      // the catch below can still answer with a clean 500.
      const body = JSON.stringify({
        ...serializeTranslation(translation),
        thread: serializeThread(thread),
        others: threads.filter((versions) => versions !== thread).map((versions) => ({
          id: versions[versions.length - 1].id,
          translatorId: versions[0].translatorId,
          createdBy: publicName(versions[0].translator),
          targetLanguage: versions[0].targetLanguage,
        })),
      });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(body);
    } catch (error) {
      console.error('Error fetching translation:', error);
      if (!res.headersSent) reply(res, 500, { error: 'Failed to fetch translation' });
    }
  } else if (req.method === 'PUT') {
    const authResult = await authenticateUser(req, res);

    if (authResult.error) {
      res.writeHead(authResult.statusCode, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: authResult.error }));
      return;
    }

    const user = authResult.user;

    try {
      const existingTranslation = await prisma.translation.findUnique({
        where: { id: parseInt(id) }
      });

      if (!existingTranslation) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Translation not found' }));
        return;
      }

      if (existingTranslation.translatorId !== user.id) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'You can only edit your own translations' }));
        return;
      }

      const { translatedText, targetLanguage } = req.body;

      if (!translatedText || !targetLanguage) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          error: 'Missing required fields: translatedText and targetLanguage are required'
        }));
        return;
      }

      const lengthError = tooLong([
        ['The translation', translatedText, LIMITS.text],
        ['The language', targetLanguage, LIMITS.language],
      ]);
      if (lengthError) return reply(res, 400, { error: lengthError });

      // The source text belongs to the passage and is shared with everyone
      // else translating it, so editing a translation cannot change it.
      const translation = await prisma.translation.update({
        where: { id: parseInt(id) },
        data: { text: translatedText, targetLanguage },
        include: translationInclude,
      });

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(serializeTranslation(translation)));
    } catch (error) {
      console.error('Error updating translation:', error);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Failed to update translation' }));
    }
  } else if (req.method === 'DELETE') {
    await deleteTranslation(req, res, id);
  } else {
    res.writeHead(405, { 'Allow': 'GET, PUT, DELETE' });
    res.end(`Method ${req.method} Not Allowed`);
  }
}

/**
 * DELETE /translations/:id -- the translation this version belongs to, every
 * version of it, and the nitpicks on them. By its translator or an admin.
 */
async function deleteTranslation(req, res, id) {
  const authResult = await authenticateUser(req);
  if (authResult.error) return reply(res, authResult.statusCode, { error: authResult.error });
  const user = authResult.user;

  try {
    const version = await prisma.translation.findUnique({ where: { id: Number(id) || 0 } });
    if (!version) return reply(res, 404, { error: 'Translation not found' });
    if (version.translatorId !== user.id && !isAdmin(user)) {
      return reply(res, 403, { error: 'You can only delete your own translations' });
    }

    // The same thread toThreads makes: one translator, passage and language.
    const { count } = await prisma.translation.deleteMany({
      where: {
        passageId: version.passageId,
        translatorId: version.translatorId,
        targetLanguage: version.targetLanguage,
      },
    });
    reply(res, 200, { deleted: count });
  } catch (error) {
    console.error('Error deleting translation:', error);
    reply(res, 500, { error: 'Failed to delete translation' });
  }
}
