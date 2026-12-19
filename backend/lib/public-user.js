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

// Names that would pass someone off as speaking for the site. Matched
// ignoring case, digits and _ . - so "Admin_" and "mod.erator1" count too.
const RESERVED = new Set([
  'admin', 'administrator', 'moderator', 'mod', 'staff', 'support', 'help',
  'official', 'system', 'root', 'team', 'translaticism', 'linguapost',
  'anonymous', '관리자', '운영자',
]);

export const isReservedNickname = (nickname) =>
  RESERVED.has(nickname.toLowerCase().replace(/[\d_.-]/g, ''));

const MIN_LENGTH = 2;
const MAX_LENGTH = 30;

/**
 * Returns { nickname } cleaned up, or { error } saying what is wrong with it.
 * Only an admin may take a reserved name.
 */
export function parseNickname(input, { allowReserved = false } = {}) {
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
  if (!allowReserved && isReservedNickname(nickname)) {
    return { error: 'That nickname is reserved. Please pick another.' };
  }
  return { nickname };
}
