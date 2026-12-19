// Languages that need the Greek face rather than the Korean-first reading
// stack. Both ancient (grc) and modern (el) Greek use the same block.
const GREEK_LANGUAGES = new Set(['grc', 'el']);

// Languages written in the Latin alphabet, whose accents the Korean-first
// reading stack draws badly.
const LATIN_LANGUAGES = new Set(['en', 'es', 'fr']);

/**
 * Font utility class for text in `language`. Returns the fallback when the
 * language needs nothing special, so callers never end up with two competing
 * font-family utilities on one element.
 */
export const fontClassFor = (language, fallback = '') => {
  if (GREEK_LANGUAGES.has(language)) return 'font-greek';
  if (LATIN_LANGUAGES.has(language)) return 'font-latin';
  return fallback;
};
