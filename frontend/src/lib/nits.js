// A nitpick can point at the exact words it is about. The quoted words are
// stored in the comment text as a leading "> " line, so no extra column is
// needed and the raw text still reads sensibly.

export const formatNit = (quote, note) => {
  const words = (quote || '').replace(/\s+/g, ' ').trim();
  return words ? `> ${words}\n\n${note.trim()}` : note.trim();
};

export const parseNit = (text) => {
  const match = text.match(/^> (.+)\n\n([\s\S]+)$/);
  return match ? { quote: match[1], note: match[2] } : { quote: null, note: text };
};
