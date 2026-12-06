import { describe, expect, it } from 'vitest';
import { animalDataPath, animalPath, formatLocation, joinBase, parseLocation, regionPath } from '../../src/lib/url';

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
    expect(parseLocation(BASE, '/closetonature/in/goa/')).toMatchObject({ home: true, state: 'goa', animal: null });
    expect(parseLocation(BASE, '/closetonature/').state).toBeNull();
  });

  it('reads an animal in any state (G6b)', () => {
    expect(parseLocation(BASE, '/closetonature/in/goa/indian-pangolin/')).toMatchObject({ animal: 'indian-pangolin', state: 'goa', home: false });
  });

  it('reads an animal, park, group, sort and section', () => {
    const s = parseLocation(BASE, '/closetonature/in/kerala/great-hornbill/', '?park=thattekad&group=birds&sort=name', '#how-to-spot');
    expect(s).toEqual({ animal: 'great-hornbill', home: false, state: 'kerala', park: 'thattekad', group: 'birds', sort: 'name', section: 'how-to-spot' });
  });

  it('falls back to defaults for unknown values', () => {
    const s = parseLocation(BASE, '/closetonature/in/kerala/', '?group=fish&sort=size&park=Bad%20Park', '#nowhere');
    expect(s).toMatchObject({ group: 'all', sort: 'spot', park: null, section: null });
  });

  it('does not treat other paths as animals', () => {
    expect(parseLocation(BASE, '/closetonature/sources/').animal).toBeNull();
    expect(parseLocation(BASE, '/closetonature/in/Goa!/tiger/').animal).toBeNull();
    expect(parseLocation(BASE, '/closetonature/in/goa/tiger/extra/').animal).toBeNull();
  });
});

describe('formatLocation', () => {
  it('round-trips with parseLocation', () => {
    const state = { state: 'kerala', animal: 'purple-frog', park: 'periyar', group: 'amphibians' as const, sort: 'risk' as const };
    const out = formatLocation(BASE, state);
    expect(out).toBe('/closetonature/in/kerala/purple-frog/?park=periyar&group=amphibians&sort=risk');
    const [path, search] = out.split('?');
    expect(parseLocation(BASE, path, `?${search}`)).toMatchObject(state);
  });

  it('leaves defaults out and keeps the home path', () => {
    expect(formatLocation(BASE, { state: 'kerala', animal: null, park: null, group: 'all', sort: 'spot' })).toBe('/closetonature/in/kerala/');
    expect(formatLocation(BASE, { state: 'kerala', animal: null, park: null, group: 'all', sort: 'spot', homePath: '' })).toBe('/closetonature/');
    expect(formatLocation(BASE, { state: 'goa', animal: 'tiger', park: 'mhadei', group: 'all', sort: 'spot' })).toBe('/closetonature/in/goa/tiger/?park=mhadei');
  });
});

describe('addresses per state (G6b)', () => {
  it('keeps every Kerala address and gives each other state its own', () => {
    expect(regionPath('kerala')).toBe('in/kerala/');
    expect(regionPath('goa')).toBe('in/goa/');
    expect(animalPath('tiger', 'kerala')).toBe('in/kerala/tiger/');
    expect(animalPath('tiger', 'goa')).toBe('in/goa/tiger/');
    expect(animalDataPath('tiger', 'kerala', 'kerala')).toBe('data/animals/tiger.json');
    expect(animalDataPath('tiger', 'goa', 'kerala')).toBe('data/goa/animals/tiger.json');
  });
});
