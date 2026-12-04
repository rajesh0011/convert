// Pure text transformation helpers (easy to unit test).

const words = (str) =>
  str
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_\-.]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

export const toUpper = (s) => s.toUpperCase();
export const toLower = (s) => s.toLowerCase();

// Capitalizes every word while keeping the original spacing / new lines.
export const toTitle = (s) => s.toLowerCase().replace(/(^|[\s\-(["'])(\p{L})/gu, (m, p, c) => p + c.toUpperCase());

export const toSentence = (s) =>
  s.toLowerCase().replace(/(^\s*|[.!?]\s+|\n\s*)(\p{L})/gu, (m, p, c) => p + c.toUpperCase());

export const toAlternating = (s) => {
  let i = 0;
  return s.replace(/\p{L}/gu, (c) => (i++ % 2 === 0 ? c.toLowerCase() : c.toUpperCase()));
};

export const toInverse = (s) =>
  s.replace(/\p{L}/gu, (c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()));

const perLine = (fn) => (s) => s.split('\n').map(fn).join('\n');

export const toCamel = perLine((line) =>
  words(line)
    .map((w, i) => (i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join('')
);
export const toPascal = perLine((line) =>
  words(line).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('')
);
export const toSnake = perLine((line) => words(line).map((w) => w.toLowerCase()).join('_'));
export const toKebab = perLine((line) => words(line).map((w) => w.toLowerCase()).join('-'));
export const toConstant = perLine((line) => words(line).map((w) => w.toUpperCase()).join('_'));

export const removeExtraSpaces = (s) =>
  s
    .split('\n')
    .map((l) => l.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');

export const removeLineBreaks = (s) => s.replace(/\s*\n+\s*/g, ' ').trim();
export const reverseText = (s) => Array.from(s).reverse().join('');
export const sortLines = (s) => s.split('\n').sort((a, b) => a.localeCompare(b)).join('\n');
export const uniqueLines = (s) => Array.from(new Set(s.split('\n'))).join('\n');

export const textStats = (s) => {
  const trimmed = s.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
  return {
    characters: s.length,
    charactersNoSpaces: s.replace(/\s/g, '').length,
    words: wordCount,
    sentences: trimmed ? (trimmed.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || []).length : 0,
    lines: s ? s.split('\n').length : 0,
    readingTime: Math.max(wordCount ? 1 : 0, Math.ceil(wordCount / 200)),
  };
};
