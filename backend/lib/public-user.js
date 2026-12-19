/**
 * What other people may know about a user: an id and a nickname. `email`
 * comes from Google and identifies a real person, so it is only ever sent to
 * that person. Load users for display with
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
    ? input.normalize('NFC').trim()
    : '';
  const length = [...nickname].length;

  if (length < MIN_LENGTH || length > MAX_LENGTH) {
    return { error: `A nickname needs ${MIN_LENGTH} to ${MAX_LENGTH} characters.` };
  }
  if (nickname.includes('@')) {
    return { error: 'A nickname cannot contain @, so nobody posts their email by accident.' };
  }
  if (/\s/u.test(nickname)) {
    return { error: 'A nickname cannot contain spaces. Try _ or . instead.' };
  }
  // Like a username anywhere: letters in any script, digits, _ . and -.
  // Nothing invisible, so one nickname cannot pass for another.
  if (!/^[\p{L}\p{M}\p{N}_.-]+$/u.test(nickname)) {
    return { error: 'A nickname can use only letters, numbers, _ . and -.' };
  }
  return { nickname };
}
