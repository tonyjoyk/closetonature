// The list's tie rule and light-tile words (more-animals plan, section 3).
import { describe, expect, it } from 'vitest';
import { sortWithTiers } from '../../src/state/list';
import { list } from '../../src/copy/list';
import type { IndexAnimal } from '../../src/lib/types';

const animal = (slug: string, tier: 'featured' | 'more', spot: number | null, risk: number | null, name = slug): IndexAnimal => ({
  slug,
  name,
  group: 'birds',
  tier,
  kind: null,
  sub: null,
  spot,
  risk: { category: null, number: risk },
  trend: null,
  photo: null,
  parks: [],
  parks_confirmed: 0,
  park_status: [],
  venomous: false,
  look_for: null,
  draft: true,
});

describe('sortWithTiers', () => {
  const xs = [animal('a-more', 'more', null, 5), animal('b-feat', 'featured', null, 5), animal('c-feat', 'featured', 7, 1), animal('d-more', 'more', null, 9)];

  it('puts a featured animal first on a tie, then sorts by name', () => {
    expect(sortWithTiers(xs, 'spot').map((a) => a.slug)).toEqual(['c-feat', 'b-feat', 'a-more', 'd-more']);
    expect(sortWithTiers(xs, 'risk').map((a) => a.slug)).toEqual(['d-more', 'b-feat', 'a-more', 'c-feat']);
  });

  it('sorts by name across both tiers', () => {
    expect(sortWithTiers(xs, 'name').map((a) => a.slug)).toEqual(['a-more', 'b-feat', 'c-feat', 'd-more']);
  });

  it('puts an animal with no park last in the nearest sort', () => {
    const d = (a: IndexAnimal) => (a.slug === 'a-more' ? Infinity : a.slug === 'd-more' ? 3 : 10);
    expect(sortWithTiers(xs, 'nearest', d).map((a) => a.slug)).toEqual(['d-more', 'b-feat', 'c-feat', 'a-more']);
  });
});

describe('light tile words', () => {
  it('shows the kind word and the risk word, never a spotting word', () => {
    expect(list.lightWords('viper', 'VU')).toBe('Viper · Vulnerable');
    expect(list.lightWords(null, 'LC')).toBe('Not threatened');
    expect(list.lightWords('tree or bush frog', null)).toBe('Tree or bush frog · No risk category yet');
  });

  it('names a kind in the heading', () => {
    expect(list.heading('Kerala', 9, 'reptiles', null, '', 'snakes')).toBe('9 snakes in Kerala');
    expect(list.heading('Kerala', 1, 'amphibians', null, '', 'toads')).toBe('1 toad in Kerala');
    expect(list.heading('Kerala', 117, 'all', null, '')).toBe('117 animals in Kerala');
  });
});
