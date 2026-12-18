import prisma from '../lib/prisma.js';
import { authenticateUser } from '../auth/middleware.js';
import { isAdmin } from '../lib/admins.js';
import { reply } from '../lib/respond.js';

/**
 * DELETE /reports/:id -- dismiss a report, leaving what was reported. Other
 * people's reports of the same thing go with it. Admins only.
 */
export default async function handler(req, res) {
  if (req.method !== 'DELETE') {
    res.setHeader('Allow', 'DELETE');
    return reply(res, 405, { error: 'Method not allowed' });
  }

  const authResult = await authenticateUser(req);
  if (authResult.error) return reply(res, authResult.statusCode, { error: authResult.error });
  if (!isAdmin(authResult.user)) return reply(res, 403, { error: 'Only admins can dismiss reports' });

  try {
    const report = await prisma.report.findUnique({ where: { id: Number(req.query.id) || 0 } });
    if (!report) return reply(res, 404, { error: 'Report not found' });

    const { count } = await prisma.report.deleteMany({
      where: report.translationId
        ? { translationId: report.translationId }
        : { commentId: report.commentId },
    });
    reply(res, 200, { dismissed: count });
  } catch (error) {
    console.error('Error dismissing report:', error);
    reply(res, 500, { error: 'Failed to dismiss report' });
  }
}
