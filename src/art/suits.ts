import type { Suit } from '../engine/cards';

/** Suit shapes in a 100×100 box. Drawn as vectors so they never render as emoji. */
const SHAPES: Record<Suit, string> = {
  H: '<path d="M50 90 C22 66 4 48 4 29 C4 14 15 4 28 4 C38 4 46 10 50 19 C54 10 62 4 72 4 C85 4 96 14 96 29 C96 48 78 66 50 90 Z"/>',
  D: '<path d="M50 2 L88 50 L50 98 L12 50 Z"/>',
  S: '<path d="M50 4 C78 30 96 44 96 61 C96 75 86 83 74 83 C64 83 57 78 53 71 C54 81 58 90 66 96 L34 96 C42 90 46 81 47 71 C43 78 36 83 26 83 C14 83 4 75 4 61 C4 44 22 30 50 4 Z"/>',
  C:
    '<circle cx="50" cy="27" r="21"/><circle cx="27" cy="59" r="21"/><circle cx="73" cy="59" r="21"/>' +
    '<rect x="40" y="40" width="20" height="24"/>' +
    '<path d="M46 60 C46 79 41 89 32 96 L68 96 C59 89 54 79 54 60 Z"/>',
};

/** A suit shape of `size` centred on (x, y), optionally upside down. */
export function suitShape(suit: Suit, x: number, y: number, size: number, fill: string, flip = false): string {
  const s = size / 100;
  const rot = flip ? ' rotate(180 50 50)' : '';
  return `<g fill="${fill}" transform="translate(${x - size / 2} ${y - size / 2}) scale(${s})${rot}">${SHAPES[suit]}</g>`;
}
