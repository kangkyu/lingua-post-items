// Languages that need the Greek face rather than the Korean-first reading
// stack. Both ancient (grc) and modern (el) Greek use the same block.
const GREEK_LANGUAGES = new Set(['grc', 'el']);

/**
 * Font utility class for text in `language`. Returns the fallback when the
 * language needs nothing special, so callers never end up with two competing
 * font-family utilities on one element.
 */
export const fontClassFor = (language, fallback = '') =>
  GREEK_LANGUAGES.has(language) ? 'font-greek' : fallback;
