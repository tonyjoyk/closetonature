// The state a page shows (G6b): storage keys, the other state at a point, and the zoom shift. Each state's
// facts come from states/registry.json and data/published/states.json, never from this file.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { otherStateAt, stateKey, zoomShift } from '../../src/lib/region';
import registry from '../../states/registry.json';

const published = JSON.parse(readFileSync('data/published/states.json', 'utf8')) as { default: string; states: { slug: string; name: string; minzoom: number }[] };
const states = registry.states.map((s) => ({ slug: s.slug, name: s.name, view: s.view as [number, number, number, number] }));
const region = (slug: string) => ({ slug, default: registry.default, states });

describe('state storage keys', () => {
  it("keeps today's key for the default state and adds the state for every other", () => {
    for (const s of registry.states) {
      expect(stateKey('ctn.list.recent', region(s.slug))).toBe(s.slug === registry.default ? 'ctn.list.recent' : `ctn.list.recent.${s.slug}`);
    }
  });
});

describe('the other state at a point', () => {
  it('finds Goa for a visitor near Panaji on the Kerala page, and nothing on the Goa page', () => {
    expect(otherStateAt(region('kerala'), { lon: 73.83, lat: 15.49 })).toEqual({ slug: 'goa', name: 'Goa' });
    expect(otherStateAt(region('goa'), { lon: 73.83, lat: 15.49 })).toBeNull();
  });

  it('finds Kerala for a visitor in Kochi on the Goa page, and nothing for Bengaluru', () => {
    expect(otherStateAt(region('goa'), { lon: 76.28, lat: 9.97 })).toEqual({ slug: 'kerala', name: 'Kerala' });
    expect(otherStateAt(region('goa'), { lon: 77.59, lat: 12.97 })).toBeNull();
    expect(otherStateAt(region('kerala'), { lon: 77.59, lat: 12.97 })).toBeNull();
  });
});

describe('zoom shift', () => {
  it("moves Kerala's zoom rules by the difference in first tile zoom", () => {
    for (const s of published.states) expect(zoomShift(s)).toBe(s.minzoom - 6);
    expect(zoomShift(published.states.find((s) => s.slug === published.default)!)).toBe(0);
  });
});
