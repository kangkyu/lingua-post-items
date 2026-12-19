import prisma from '../lib/prisma.js';
import { authenticateUser } from '../auth/middleware.js';
import { listNotifications } from '../lib/notifications.js';
import { reply } from '../lib/respond.js';

/**
 * GET /notifications -- { newCount, items }: nitpicks on your translations,
 *   replies where you nitpicked, and new versions since your nitpick.
 * PUT /notifications -- mark everything so far as seen.
 */
export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'PUT') {
    res.setHeader('Allow', 'GET, PUT');
    return reply(res, 405, { error: 'Method not allowed' });
  }

  const authResult = await authenticateUser(req);
  if (authResult.error) return reply(res, authResult.statusCode, { error: authResult.error });
  const user = authResult.user;

  try {
    if (req.method === 'PUT') {
      await prisma.user.update({ where: { id: user.id }, data: { notificationsSeenAt: new Date() } });
      return reply(res, 200, { newCount: 0 });
    }
    reply(res, 200, await listNotifications(user));
  } catch (error) {
    console.error('Error handling notifications:', error);
    reply(res, 500, { error: 'Failed to load notifications' });
  }
}
