/**
 * The Word of the Day guess list (ENABLE, public domain; see src/vendor/moosii-games/wordlist/
 * NOTICE.md), vendored by moosii-games `sync-to.mjs --with-wordlist`. Each length is one JSON
 * string of words run together. The requires sit inside functions, so a length is only read
 * and parsed when a puzzle of that length is opened: none of it runs at startup.
 */
const LOADERS: Record<number, () => string> = {
  4: () => require('@/vendor/moosii-games/wordlist/words-4.json'),
  5: () => require('@/vendor/moosii-games/wordlist/words-5.json'),
  6: () => require('@/vendor/moosii-games/wordlist/words-6.json'),
  7: () => require('@/vendor/moosii-games/wordlist/words-7.json'),
  8: () => require('@/vendor/moosii-games/wordlist/words-8.json'),
};

const cache = new Map<number, ReadonlySet<string>>();

function wordsOfLength(length: number): ReadonlySet<string> {
  const cached = cache.get(length);
  if (cached) return cached;
  const load = LOADERS[length];
  const packed = load ? load() : '';
  const words = new Set<string>();
  for (let i = 0; i + length <= packed.length; i += length) words.add(packed.slice(i, i + length));
  cache.set(length, words);
  return words;
}

/**
 * The isValidWord the game is given for one answer length. The answer itself is always
 * accepted by the game, whether or not it is in the list.
 */
export function isValidWordFor(length: number): (word: string) => boolean {
  const words = wordsOfLength(length);
  return (word) => words.has(word.toUpperCase());
}
