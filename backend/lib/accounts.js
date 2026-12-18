import prisma from './prisma.js';
import { randomNickname } from './random-nickname.js';

// The database only refuses exact duplicates, but "Moss" and "moss" would
// still be mistaken for each other.
export const isNicknameTaken = async (nickname, exceptUserId) => !!await prisma.user.findFirst({
  where: { nickname: { equals: nickname, mode: 'insensitive' }, id: { not: exceptUserId } },
  select: { id: true },
});

/**
 * The user for a verified Google account, given a nickname if they have none.
 * Only the email address is kept: Google's name and photo for the person are
 * never asked for or stored.
 */
export async function findOrCreateUser({ email }) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing?.nickname) return existing;

  const nickname = await randomNickname(isNicknameTaken);
  return prisma.user.upsert({
    where: { email },
    update: { nickname },
    create: { email, nickname },
  });
}
