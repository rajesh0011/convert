import * as T from './textUtils';

test('case conversions', () => {
  expect(T.toTitle('hello wORLD\nnew line')).toBe('Hello World\nNew Line');
  expect(T.toSentence('hello. this is IT! ok')).toBe('Hello. This is it! Ok');
  expect(T.toInverse('AbC')).toBe('aBc');
  expect(T.toCamel('Hello big World')).toBe('helloBigWorld');
  expect(T.toPascal('hello big world')).toBe('HelloBigWorld');
  expect(T.toSnake('helloBigWorld')).toBe('hello_big_world');
  expect(T.toKebab('Hello Big_World')).toBe('hello-big-world');
  expect(T.toConstant('hello world')).toBe('HELLO_WORLD');
});

test('clean up helpers', () => {
  expect(T.removeExtraSpaces('  a   b  \n\n\n\nc ')).toBe('a b\n\nc');
  expect(T.removeLineBreaks('a\n b\n\nc')).toBe('a b c');
  expect(T.sortLines('b\na\nc')).toBe('a\nb\nc');
  expect(T.uniqueLines('a\nb\na')).toBe('a\nb');
  expect(T.reverseText('abc')).toBe('cba');
});

test('text stats', () => {
  expect(T.textStats('')).toMatchObject({ words: 0, characters: 0, lines: 0, readingTime: 0 });
  expect(T.textStats('Hello world. Bye!\nok')).toMatchObject({
    words: 4,
    sentences: 3,
    lines: 2,
    readingTime: 1,
  });
});
