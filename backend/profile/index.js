import prisma from '../lib/prisma.js';
import { parseNickname, serializePublicUser } from '../lib/public-user.js';
import { isNicknameTaken } from '../lib/accounts.js';
import { authenticateUser } from '../auth/middleware.js';
import { listUserTranslations } from '../lib/user-translations.js';
import { isAdmin } from '../lib/admins.js';

/**
 * GET /profile -- your own profile.
 * PUT /profile -- set your nickname: { nickname }
 */
export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'PUT') {
    res.writeHead(405, { 'Content-Type': 'application/json', 'Allow': 'GET, PUT' });
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  const authResult = await authenticateUser(req, res);

  if (authResult.error) {
    res.writeHead(authResult.statusCode, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: authResult.error }));
    return;
  }

  const user = authResult.user;

  if (req.method === 'PUT') return setNickname(req, res, user);

  try {
    // Get user with stats
    const userData = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        _count: {
          select: {
            bookmarks: true
          }
        }
      }
    });

    const translations = await listUserTranslations(user.id);

    const response = {
      user: {
        ...serializePublicUser(userData),
        nickname: userData.nickname,
        email: userData.email,
        createdAt: userData.createdAt,
        isAdmin: isAdmin(userData),
      },
      stats: {
        translationsCount: translations.length,
        bookmarksCount: userData._count.bookmarks
      },
      translations
    };

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(response));
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Failed to fetch profile data' }));
  }
}

async function setNickname(req, res, user) {
  const reply = (status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
  };
  const taken = () => reply(409, { error: 'Someone already has that nickname.' });

  const { nickname, error } = parseNickname(req.body?.nickname, { allowReserved: isAdmin(user) });
  if (error) return reply(400, { error });

  try {
    if (await isNicknameTaken(nickname, user.id)) return taken();

    const updated = await prisma.user.update({ where: { id: user.id }, data: { nickname } });
    reply(200, { ...serializePublicUser(updated), nickname: updated.nickname });
  } catch (err) {
    if (err.code === 'P2002') return taken(); // taken since we looked
    console.error('Error setting nickname:', err);
    reply(500, { error: 'Failed to save nickname' });
  }
}
