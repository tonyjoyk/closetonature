import { beforeEach, describe, expect, it } from 'vitest';
import type { KeralaIndex } from '../../src/lib/types';
import {
  clearPark,
  closePanel,
  counts,
  group,
  initStore,
  openAnimal,
  openAnimalBySlug,
  parkRank,
  selectPark,
  selectedPark,
  setGroup,
  setQuery,
  setSort,
  setUserLocation,
  sort,
  visibleAnimals,
} from '../../src/state/store';

const BASE = '/closetonature/';

const animal = (slug: string, name: string, group: KeralaIndex['animals'][number]['group'], spot: number | null, risk: number | null, parks: string[]) => ({
  slug,
  name,
  group,
  spot,
  risk: { category: null, number: risk },
  trend: null,
  photo: null,
  parks,
  draft: true,
});
const park = (slug: string, name: string, lon: number, lat: number) => ({
  slug,
  name,
  shortName: name,
  kind: 'wildlife-sanctuary',
  lon,
  lat,
  radiusKm: 5,
  count: 0,
  closedMonths: null,
  officialUrl: null,
});

const index = {
  region: 'IN-KL',
  name: 'Kerala',
  dataVersion: 'test',
  animals: [
    animal('asian-elephant', 'Asian elephant', 'mammals', 7, 7, ['periyar', 'wayanad']),
    animal('great-hornbill', 'Great hornbill', 'birds', 4, 5, ['thattekad', 'periyar']),
    animal('purple-frog', 'Purple frog', 'amphibians', 1, 7, ['periyar']),
  ],
  parks: [park('periyar', 'Periyar', 77.16, 9.47), park('thattekad', 'Thattekad', 76.7, 10.13), park('wayanad', 'Wayanad', 76.25, 11.7)],
  towns: [],
} as unknown as KeralaIndex;

beforeEach(() => initStore(index, { pathname: BASE }, { base: BASE }));

describe('store', () => {
  it('sorts by chance of spotting by default', () => {
    expect(visibleAnimals.value.map((a) => a.slug)).toEqual(['asian-elephant', 'great-hornbill', 'purple-frog']);
  });

  it('sorts by risk, then name', () => {
    setSort('risk');
    expect(visibleAnimals.value.map((a) => a.slug)).toEqual(['asian-elephant', 'purple-frog', 'great-hornbill']);
  });

  it('ignores nearest until the location is known, then sorts by distance', () => {
    setSort('nearest');
    expect(sort.value).toBe('spot');
    setUserLocation({ lon: 76.3, lat: 11.6 }); // near Wayanad
    setSort('nearest');
    expect(visibleAnimals.value[0].slug).toBe('asian-elephant');
    setUserLocation('denied');
    expect(sort.value).toBe('spot');
  });

  it('filters by group and park, and counts within the park', () => {
    setGroup('birds');
    expect(visibleAnimals.value.map((a) => a.slug)).toEqual(['great-hornbill']);
    setGroup('all');
    selectPark('wayanad');
    expect(visibleAnimals.value.map((a) => a.slug)).toEqual(['asian-elephant']);
    expect(counts.value).toEqual({ all: 1, mammals: 1, birds: 0, reptiles: 0, amphibians: 0 });
    clearPark();
    expect(selectedPark.value).toBeNull();
    selectPark('not-a-park');
    expect(selectedPark.value).toBeNull();
  });

  it('searches by part of the name', () => {
    setQuery('horn');
    expect(visibleAnimals.value.map((a) => a.slug)).toEqual(['great-hornbill']);
  });

  it('ranks the open animal parks first, then the selected park, then by count', () => {
    expect(parkRank.value).toEqual(['periyar', 'thattekad', 'wayanad']);
    selectPark('wayanad');
    expect(parkRank.value[0]).toBe('wayanad');
    openAnimalBySlug('great-hornbill');
    expect(parkRank.value.slice(0, 2)).toEqual(['periyar', 'thattekad']);
  });

  it('reads the starting URL and ignores unknown slugs', () => {
    initStore(index, { pathname: `${BASE}in/kerala/purple-frog/`, search: '?park=periyar&group=amphibians' }, { base: BASE });
    expect(openAnimal.value).toBe('purple-frog');
    expect(selectedPark.value).toBe('periyar');
    expect(group.value).toBe('amphibians');
    initStore(index, { pathname: `${BASE}in/kerala/dodo/` }, { base: BASE });
    expect(openAnimal.value).toBeNull();
  });

  it('opens and closes the panel', () => {
    expect(openAnimalBySlug('dodo')).toBe(false);
    expect(openAnimalBySlug('purple-frog')).toBe(true);
    expect(openAnimal.value).toBe('purple-frog');
    closePanel();
    expect(openAnimal.value).toBeNull();
  });
});
