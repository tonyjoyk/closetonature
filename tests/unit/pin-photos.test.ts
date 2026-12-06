// The photo on each pin (src/components/map/pinPhotos.ts, G7): different animals where they can.
import { describe, expect, it } from 'vitest';
import { choosePinAnimals } from '../../src/components/map/pinPhotos';

const a = (slug: string, photo: string | null = `photos/${slug}-128.webp`) => ({ slug, photo: photo ? { s128: photo } : null });
const peafowl = a('peafowl');
const langur = a('langur');
const squirrel = a('squirrel');
const hornbill = a('hornbill');
const pick = (pins: string[], ranked: Record<string, ReturnType<typeof a>[]>) =>
  Object.fromEntries([...choosePinAnimals(pins, new Map(Object.entries(ranked)))].map(([k, v]) => [k, v.slug]));

describe('choosePinAnimals', () => {
  it('the first park in rank order keeps its top animal; the next takes its best one not yet shown', () => {
    expect(pick(['big', 'mid', 'small'], { big: [peafowl, langur], mid: [peafowl, squirrel], small: [peafowl, langur, hornbill] })).toEqual({
      big: 'peafowl',
      mid: 'squirrel',
      small: 'langur',
    });
  });
  it('follows the order given, not the order of the map', () => {
    const ranked = { x: [peafowl, langur], y: [peafowl, squirrel] };
    expect(pick(['y', 'x'], ranked)).toEqual({ y: 'peafowl', x: 'langur' });
  });
  it('a park whose animals are all taken keeps its top-ranked animal', () => {
    expect(pick(['a', 'b'], { a: [langur], b: [langur] })).toEqual({ a: 'langur', b: 'langur' });
    expect(pick(['a', 'b', 'c'], { a: [peafowl], b: [langur], c: [langur, peafowl] })).toEqual({ a: 'peafowl', b: 'langur', c: 'langur' });
  });
  it('two animals with the same picture count as one photo', () => {
    const twin = a('twin', peafowl.photo!.s128);
    expect(pick(['a', 'b'], { a: [peafowl], b: [twin, langur] })).toEqual({ a: 'peafowl', b: 'langur' });
  });
  it('an animal with no photo is its own; a park with no animals is left out', () => {
    const plain = a('plain', null);
    expect(pick(['a', 'b', 'c'], { a: [plain], b: [plain, langur], c: [] })).toEqual({ a: 'plain', b: 'langur' });
  });
  it('only the pins given take part: a dot does not use up a photo', () => {
    expect(pick(['b'], { a: [peafowl], b: [peafowl, langur] })).toEqual({ b: 'peafowl' });
  });
});
