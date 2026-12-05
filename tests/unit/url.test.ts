import { describe, expect, it } from 'vitest';
import { formatLocation, joinBase, parseLocation } from '../../src/lib/url';

const BASE = '/closetonature/';

describe('joinBase', () => {
  it('joins with or without slashes', () => {
    expect(joinBase('/closetonature/', 'in/kerala/')).toBe('/closetonature/in/kerala/');
    expect(joinBase('/closetonature', '/in/kerala/')).toBe('/closetonature/in/kerala/');
    expect(joinBase('/', 'sources/')).toBe('/sources/');
    expect(joinBase(BASE)).toBe(BASE);
  });
});

describe('parseLocation', () => {
  it('reads the home pages', () => {
    expect(parseLocation(BASE, '/closetonature/').home).toBe(true);
    expect(parseLocation(BASE, '/closetonature/in/kerala/').home).toBe(true);
  });

  it('reads an animal, park, group, sort and section', () => {
    const s = parseLocation(BASE, '/closetonature/in/kerala/great-hornbill/', '?park=thattekad&group=birds&sort=name', '#how-to-spot');
    expect(s).toEqual({ animal: 'great-hornbill', home: false, park: 'thattekad', group: 'birds', sort: 'name', section: 'how-to-spot' });
  });

  it('falls back to defaults for unknown values', () => {
    const s = parseLocation(BASE, '/closetonature/in/kerala/', '?group=fish&sort=size&park=Bad%20Park', '#nowhere');
    expect(s).toMatchObject({ group: 'all', sort: 'spot', park: null, section: null });
  });

  it('does not treat other paths as animals', () => {
    expect(parseLocation(BASE, '/closetonature/sources/').animal).toBeNull();
    expect(parseLocation(BASE, '/closetonature/in/goa/tiger/').animal).toBeNull();
  });
});

describe('formatLocation', () => {
  it('round-trips with parseLocation', () => {
    const state = { animal: 'purple-frog', park: 'periyar', group: 'amphibians' as const, sort: 'risk' as const };
    const out = formatLocation(BASE, state);
    expect(out).toBe('/closetonature/in/kerala/purple-frog/?park=periyar&group=amphibians&sort=risk');
    const [path, search] = out.split('?');
    expect(parseLocation(BASE, path, `?${search}`)).toMatchObject(state);
  });

  it('leaves defaults out and keeps the home path', () => {
    expect(formatLocation(BASE, { animal: null, park: null, group: 'all', sort: 'spot' })).toBe('/closetonature/in/kerala/');
    expect(formatLocation(BASE, { animal: null, park: null, group: 'all', sort: 'spot', homePath: '' })).toBe('/closetonature/');
  });
});
