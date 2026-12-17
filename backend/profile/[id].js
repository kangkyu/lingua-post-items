import prisma from '../lib/prisma.js';
import { publicUserSelect, serializePublicUser } from '../lib/public-user.js';
import { listUserTranslations } from '../lib/user-translations.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  const userId = parseInt(req.query.id);

  if (!userId || isNaN(userId)) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'User ID is required' }));
    return;
  }

  try {
    // Get user with stats (public profile - no email)
    const userData = await prisma.user.findUnique({
      where: { id: userId },
      select: { ...publicUserSelect, createdAt: true }
    });

    if (!userData) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'User not found' }));
      return;
    }

    const translations = await listUserTranslations(userId);

    const response = {
      user: {
        ...serializePublicUser(userData),
        createdAt: userData.createdAt
      },
      stats: {
        translationsCount: translations.length
      },
      translations
    };

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(response));
  } catch (error) {
    console.error('Error fetching public profile:', error);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Failed to fetch profile data' }));
  }
}
