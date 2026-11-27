import { countCharacters } from './character-count';

export type ManuscriptBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'dialogue'; text: string; speakerName: string };

export const speakerNameLimit = 24;

export function normalizeText(value: string) {
  return value.replace(/\r\n?/g, '\n').normalize('NFC');
}

export function manuscriptBody(blocks: readonly { text: string }[]) {
  return blocks.map(block => normalizeText(block.text)).join('\n\n');
}

export function manuscriptLength(blocks: readonly { text: string }[]) {
  return blocks.reduce((sum, block) => sum + countCharacters(normalizeText(block.text)), 0);
}
