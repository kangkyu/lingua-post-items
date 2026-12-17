/**
 * What other people may know about a user: an id and a nickname. `name`,
 * `email` and `avatar` come from Google and identify a real person, so they
 * are only ever sent to that person. Load users for display with
 * publicUserSelect, so the rest never leaves the database.
 */
export const publicUserSelect = { id: true, nickname: true };

// Everyone is given a nickname at sign-in, so the fallback should never show.
export const publicName = (user) => user.nickname || 'Anonymous';

export const serializePublicUser = (user) => ({ id: user.id, name: publicName(user) });

const MIN_LENGTH = 2;
const MAX_LENGTH = 30;

/** Returns { nickname } cleaned up, or { error } saying what is wrong with it. */
export function parseNickname(input) {
  const nickname = typeof input === 'string'
    ? input.normalize('NFC').replace(/\s+/g, ' ').trim()
    : '';
  const length = [...nickname].length;

  if (length < MIN_LENGTH || length > MAX_LENGTH) {
    return { error: `A nickname needs ${MIN_LENGTH} to ${MAX_LENGTH} characters.` };
  }
  if (nickname.includes('@')) {
    return { error: 'A nickname cannot contain @, so nobody posts their email by accident.' };
  }
  // Invisible characters would let one nickname pass for another.
  if (/\p{C}/u.test(nickname)) {
    return { error: 'That nickname contains characters that cannot be shown.' };
  }
  return { nickname };
}
