// The first letter as a reader sees it. No Intl.Segmenter, so server and browser pick the same one.
const FIRST_LETTER = /^(?:\p{Regional_Indicator}{2}|.(?:[\p{M}\p{Emoji_Modifier}\uFE0F]|\u200D.)*)/su;

function firstLetter(word: string): string {
  return FIRST_LETTER.exec(word)?.[0] ?? '';
}

/** First letters of the first and last word ("Ada Lovelace" → "AL"), upper-cased alike in every locale. */
export function getInitials(name: string): string {
  const words = name.normalize('NFC').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  const first = firstLetter(words[0]);
  const last = words.length > 1 ? firstLetter(words[words.length - 1]) : '';
  return (first + last).toUpperCase().normalize('NFC');
}
