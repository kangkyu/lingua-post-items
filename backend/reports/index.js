import prisma from '../lib/prisma.js';
import { authenticateUser } from '../auth/middleware.js';
import { isAdmin } from '../lib/admins.js';
import { publicUserSelect, publicName } from '../lib/public-user.js';
import { reply } from '../lib/respond.js';

export const MAX_REASON_LENGTH = 500;

/**
 * POST /reports -- flag a translation or a nitpick: { translationId } or
 *   { commentId }, with an optional { reason }.
 * GET /reports -- every open report, newest first. Admins only.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST' && req.method !== 'GET') {
    res.setHeader('Allow', 'GET, POST');
    return reply(res, 405, { error: 'Method not allowed' });
  }

  const authResult = await authenticateUser(req);
  if (authResult.error) return reply(res, authResult.statusCode, { error: authResult.error });
  const user = authResult.user;

  try {
    if (req.method === 'POST') return await createReport(req, res, user);
    if (!isAdmin(user)) return reply(res, 403, { error: 'Only admins can see reports' });
    return reply(res, 200, await listReports());
  } catch (error) {
    console.error('Error handling report:', error);
    reply(res, 500, { error: 'Something went wrong with that report' });
  }
}

async function createReport(req, res, user) {
  const translationId = Number(req.body?.translationId) || null;
  const commentId = Number(req.body?.commentId) || null;
  if (!translationId === !commentId) {
    return reply(res, 400, { error: 'Report either a translation or a comment' });
  }

  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
  if (reason.length > MAX_REASON_LENGTH) {
    return reply(res, 400, { error: `Keep the reason under ${MAX_REASON_LENGTH} characters` });
  }

  const target = translationId
    ? await prisma.translation.findUnique({ where: { id: translationId }, select: { translatorId: true } })
    : await prisma.comment.findUnique({ where: { id: commentId }, select: { userId: true } });
  if (!target) return reply(res, 404, { error: 'That is no longer there' });
  if ((target.translatorId ?? target.userId) === user.id) {
    return reply(res, 400, { error: 'You can delete your own posts instead' });
  }

  // Reporting the same thing twice adds nothing for the admin to read.
  const where = { reporterId: user.id, translationId, commentId };
  const existing = await prisma.report.findFirst({ where });
  if (existing) return reply(res, 200, { id: existing.id });

  const report = await prisma.report.create({ data: { ...where, reason: reason || null } });
  reply(res, 201, { id: report.id });
}

async function listReports() {
  const reports = await prisma.report.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      reporter: { select: publicUserSelect },
      translation: {
        include: {
          translator: { select: publicUserSelect },
          passage: { select: { id: true, text: true } },
        },
      },
      comment: {
        include: {
          user: { select: publicUserSelect },
          translation: { select: { id: true, text: true } },
        },
      },
    },
  });

  return reports.map(({ id, reason, createdAt, reporter, translation, comment }) => ({
    id,
    reason,
    createdAt,
    reportedBy: publicName(reporter),
    ...(translation ? {
      kind: 'translation',
      translationId: translation.id,
      text: translation.text,
      author: publicName(translation.translator),
      sentenceId: translation.passage.id,
      sentence: translation.passage.text,
    } : {
      kind: 'comment',
      commentId: comment.id,
      translationId: comment.translation.id,
      text: comment.text,
      author: publicName(comment.user),
      onText: comment.translation.text,
    }),
  }));
}
