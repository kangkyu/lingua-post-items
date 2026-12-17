import prisma from './prisma.js';
import { randomNickname } from './random-nickname.js';

// The database only refuses exact duplicates, but "Moss" and "moss" would
// still be mistaken for each other.
export const isNicknameTaken = async (nickname, exceptUserId) => !!await prisma.user.findFirst({
  where: { nickname: { equals: nickname, mode: 'insensitive' }, id: { not: exceptUserId } },
  select: { id: true },
});

/** The user for a verified Google profile, given a nickname if they have none. */
export async function findOrCreateUser({ email, name, picture }) {
  const existing = await prisma.user.findUnique({ where: { email } });
  const nickname = existing?.nickname ?? await randomNickname(isNicknameTaken);
  const details = { name, avatar: picture, nickname };

  return prisma.user.upsert({
    where: { email },
    update: details,
    create: { email, ...details },
  });
}
