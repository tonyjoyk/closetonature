// Which parks a roaming animal may stand at (src/components/roam/links.ts; G7: Goa's links with a source only).
import { describe, expect, it } from 'vitest';
import { linkedParks, speciesByPark } from '../../src/components/roam/links';
import type { IndexAnimal, IndexPark } from '../../src/lib/types';

const animal = (slug: string, parks: string[], park_status: string[], spot = 5) => ({ slug, name: slug, group: 'mammals', spot, parks, park_status }) as unknown as IndexAnimal;
const park = (slug: string, count: number) => ({ slug, name: slug, count, lon: 0, lat: 0 }) as unknown as IndexPark;

describe('linkedParks', () => {
  const gaur = animal('gaur', ['mollem', 'bondla', 'mhadei'], ['likely', 'unconfirmed', 'confirmed']);
  it('keeps every link without statuses (Kerala, as before G7)', () => {
    expect(linkedParks(gaur)).toEqual(['mollem', 'bondla', 'mhadei']);
  });
  it('keeps only links of the statuses asked for', () => {
    expect(linkedParks(gaur, ['confirmed', 'likely'])).toEqual(['mollem', 'mhadei']);
    expect(linkedParks(gaur, ['confirmed'])).toEqual(['mhadei']);
  });
  it('counts a link with no status as unconfirmed', () => {
    const a = { slug: 'x', parks: ['a', 'b'], park_status: ['likely'] } as unknown as IndexAnimal;
    expect(linkedParks(a, ['confirmed', 'likely'])).toEqual(['a']);
    expect(linkedParks(a, ['unconfirmed'])).toEqual(['b']);
  });
});

describe('speciesByPark with statuses', () => {
  const animals = [
    animal('gaur', ['mollem', 'bondla'], ['likely', 'unconfirmed']),
    animal('malabar-giant-squirrel', ['mollem', 'bondla'], ['confirmed', 'likely']),
    animal('great-hornbill', ['mollem', 'netravali'], ['confirmed', 'unconfirmed']),
  ];
  const parks = [park('mollem', 37), park('bondla', 15), park('netravali', 7)];
  it('a park whose only links have no source gets no roamer', () => {
    const order = speciesByPark(animals, parks, () => true, ['confirmed', 'likely']);
    expect(order.has('netravali')).toBe(false);
    expect(order.get('bondla')).toEqual(['malabar-giant-squirrel']);
    expect(new Set(order.get('mollem'))).toEqual(new Set(['gaur', 'malabar-giant-squirrel', 'great-hornbill']));
  });
  it('without statuses every link counts', () => {
    const order = speciesByPark(animals, parks, () => true);
    expect(order.get('netravali')).toEqual(['great-hornbill']);
    expect(new Set(order.get('bondla'))).toEqual(new Set(['gaur', 'malabar-giant-squirrel']));
  });
});
