import prisma from './prisma.js';
import { publicUserSelect, publicName } from './public-user.js';

// Older activity is not worth showing, and this keeps the queries small.
const DAYS_KEPT = 90;
const MAX_ITEMS = 50;

/**
 * What has happened that `user` would want to know about, newest first:
 *
 * - nitpick: someone commented on your translation
 * - reply:   someone commented on a translation you nitpicked
 * - version: a translation you nitpicked has a new version since your nitpick
 *
 * Nothing is stored for this: it is all read from comments and translations.
 * An item is new if it happened after user.notificationsSeenAt.
 */
export async function listNotifications(user) {
  const since = new Date(Date.now() - DAYS_KEPT * 24 * 60 * 60 * 1000);

  const myTranslations = await prisma.translation.findMany({
    where: { translatorId: user.id },
    select: { id: true },
  });
  const myComments = await prisma.comment.findMany({
    where: { userId: user.id },
    select: {
      createdAt: true,
      translation: { select: { id: true, passageId: true, targetLanguage: true, translatorId: true } },
    },
  });
  // Your own replies on your own translations are not nitpicks you made.
  const nitpicked = myComments.filter((c) => c.translation.translatorId !== user.id);

  const comments = await prisma.comment.findMany({
    where: {
      userId: { not: user.id },
      createdAt: { gte: since },
      translationId: {
        in: [...myTranslations.map((t) => t.id), ...nitpicked.map((c) => c.translation.id)],
      },
    },
    include: {
      user: { select: publicUserSelect },
      translation: { include: { passage: { select: { text: true } } } },
    },
    orderBy: { createdAt: 'desc' },
    take: MAX_ITEMS,
  });

  // New versions in the same thread as a version you nitpicked, posted after
  // your nitpick. See lib/versions.js for what a thread is.
  const newVersions = nitpicked.length === 0 ? [] : await prisma.translation.findMany({
    where: {
      createdAt: { gte: since },
      OR: nitpicked.map(({ createdAt, translation }) => ({
        passageId: translation.passageId,
        targetLanguage: translation.targetLanguage,
        translatorId: translation.translatorId,
        createdAt: { gt: createdAt },
      })),
    },
    include: {
      translator: { select: publicUserSelect },
      passage: { select: { text: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: MAX_ITEMS,
  });

  const items = [
    ...comments.map((comment) => ({
      id: `comment-${comment.id}`,
      kind: comment.translation.translatorId === user.id ? 'nitpick' : 'reply',
      by: publicName(comment.user),
      byTranslator: comment.userId === comment.translation.translatorId,
      text: comment.text,
      sentence: comment.translation.passage.text,
      translationId: comment.translationId,
      createdAt: comment.createdAt,
    })),
    ...newVersions.map((version) => ({
      id: `version-${version.id}`,
      kind: 'version',
      by: publicName(version.translator),
      byTranslator: true,
      text: version.text,
      sentence: version.passage.text,
      translationId: version.id,
      createdAt: version.createdAt,
    })),
  ]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, MAX_ITEMS)
    .map((item) => ({ ...item, isNew: item.createdAt > user.notificationsSeenAt }));

  return { newCount: items.filter((item) => item.isNew).length, items };
}
