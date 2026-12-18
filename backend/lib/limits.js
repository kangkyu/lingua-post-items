/**
 * The most characters each kind of text may have. The longest posts so far
 * were about 700 characters, so these leave room for a full paragraph.
 * frontend/src/lib/limits.js has the same numbers for the forms.
 */
export const LIMITS = {
  text: 2000, // a sentence or paragraph, and a translation of it
  comment: 2000,
  sourceName: 200,
  context: 300,
  chapter: 100,
  language: 10,
};

/**
 * The error for the first of `fields` that is too long, or null. Each field is
 * [label, value, max]; values that are not strings are left to other checks.
 */
export function tooLong(fields) {
  for (const [label, value, max] of fields) {
    if (typeof value === 'string' && value.trim().length > max) {
      return `${label} can be at most ${max.toLocaleString('en-US')} characters.`;
    }
  }
  return null;
}
