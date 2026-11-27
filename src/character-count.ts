export const postCharacterLimit = 3000;

const segmenter = new Intl.Segmenter('ko', { granularity: 'grapheme' });

export function countCharacters(value: string) {
  let count = 0;
  for (const _ of segmenter.segment(value)) count++;
  return count;
}
