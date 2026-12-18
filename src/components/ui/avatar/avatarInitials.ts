// The first letter as a reader sees it: a flag (two regional indicators), or a character with the
// marks, emoji modifiers and variation selectors that follow it, and the characters joined to it
// (ZWJ emoji). A regular expression, not Intl.Segmenter, so a server and a browser without the
// segmenter pick the same letters.
const FIRST_LETTER = /^(?:\p{Regional_Indicator}{2}|.(?:[\p{M}\p{Emoji_Modifier}\uFE0F]|\u200D.)*)/su;

function firstLetter(word: string): string {
  return FIRST_LETTER.exec(word)?.[0] ?? '';
}

/**
 * Up to two letters from a name: the first letter of the first word and of the last
 * ("Ada Lovelace" → "AL", "ada" → "A"). Whole letters, so an accent typed as a separate mark, a
 * letter outside the Basic Multilingual Plane, a flag or a joined emoji is never split. Upper-cased
 * the same way in every locale, so a server and a browser in different locales render the same
 * letters ("ilker" → "I").
 */
export function getInitials(name: string): string {
  const words = name.normalize('NFC').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  const first = firstLetter(words[0]);
  const last = words.length > 1 ? firstLetter(words[words.length - 1]) : '';
  return (first + last).toUpperCase().normalize('NFC');
}
