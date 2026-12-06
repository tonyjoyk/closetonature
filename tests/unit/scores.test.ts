// T10: the risk table (LR-S6), the score words (CH-20, CH-27, LR-S7) and the panel's pure helpers.
import { describe, expect, it } from 'vitest';
import { RISK_NUMBER } from '../../scripts/data/schema.mjs';
import { scoreWords } from '../../src/copy/panel';
import { RISK_TABLE, outOfTen, riskNumber, riskWord, spotBand, spotWord, trendScopeWord, trendWord } from '../../src/lib/scores';
import { bestPark, monthsText, orderParks, orderWays, splitRow } from '../../src/components/panel/format';

describe('risk table (LR-S6)', () => {
  it('gives one number per Red List category', () => {
    expect(riskNumber('LC')).toBe(1);
    expect(riskNumber('NT')).toBe(3);
    expect(riskNumber('VU')).toBe(5);
    expect(riskNumber('EN')).toBe(7);
    expect(riskNumber('CR')).toBe(9);
    expect(riskNumber('EW')).toBe(10);
  });

  it('gives no number for data deficient, not evaluated or no category', () => {
    expect(riskNumber('DD')).toBeNull();
    expect(riskNumber('NE')).toBeNull();
    expect(riskNumber(null)).toBeNull();
    expect(riskNumber(undefined)).toBeNull();
  });

  it('matches the table the data build uses', () => {
    expect(RISK_TABLE).toEqual(RISK_NUMBER);
  });
});

describe('score words', () => {
  it('names each risk category in words', () => {
    expect(riskWord('LC')).toBe('Not threatened');
    expect(riskWord('NT')).toBe('Near threatened');
    expect(riskWord('VU')).toBe('Vulnerable');
    expect(riskWord('EN')).toBe('Endangered');
    expect(riskWord('CR')).toBe('Critically endangered');
    expect(riskWord('EW')).toBe('Extinct in the wild');
  });

  it('says "Not assessed yet" for the Red List\'s own data deficient and not evaluated (CH-37)', () => {
    for (const c of ['DD', 'NE'] as const) expect(riskWord(c)).toBe('Not assessed yet');
  });

  it('says "No risk category yet" when we found no category, a statement about our sources (review F4)', () => {
    for (const c of [null, undefined] as const) expect(riskWord(c)).toBe('No risk category yet');
  });

  it('says "Being checked" for a fact the audit holds back, never "Not assessed yet" (copy review M2)', () => {
    expect(riskWord(null, true)).toBe('Being checked');
    expect(riskWord('VU', true)).toBe('Being checked');
    expect(spotWord(null, true)).toBe('Being checked');
    expect(trendWord(null, true)).toBe('Being checked');
    expect(trendWord(null)).toBe('No trend yet');
  });

  it('puts spotting scores in four bands (CH-20)', () => {
    const words = Array.from({ length: 10 }, (_, i) => spotWord(i + 1));
    expect(words).toEqual([
      'Very hard to spot',
      'Very hard to spot',
      'Hard to spot',
      'Hard to spot',
      'Fairly easy to spot',
      'Fairly easy to spot',
      'Fairly easy to spot',
      'Easy to spot',
      'Easy to spot',
      'Easy to spot',
    ]);
    expect(spotBand(4)).toBe('hard');
    expect(spotBand(null)).toBeNull();
    expect(spotBand(0)).toBeNull();
    expect(spotWord(null)).toBe(scoreWords.spot.none);
  });

  it('gives the trend as a word and whose trend it is, never a number (LR-S7)', () => {
    expect(trendWord('falling')).toBe('Falling');
    expect(trendWord('rising')).toBe('Rising');
    expect(trendWord('stable')).toBe('Stable');
    expect(trendWord(null)).toBe('No trend yet');
    expect(trendScopeWord('worldwide')).toBe('Worldwide');
    expect(trendScopeWord('india')).toBe('Across India');
    expect(trendScopeWord(null)).toBeNull();
    for (const d of ['falling', 'rising', 'stable', null] as const) expect(trendWord(d)).not.toMatch(/\d/);
  });

  it('writes every number with words next to it', () => {
    expect(outOfTen(4)).toBe('4 out of 10');
  });
});

describe('panel helpers', () => {
  it('writes months as ranges, across the new year too', () => {
    expect(monthsText([2, 3, 4, 5], 'all year')).toBe('February to May');
    expect(monthsText([11, 12, 1, 2, 3, 4], 'all year')).toBe('November to April');
    expect(monthsText([6], 'all year')).toBe('June');
    expect(monthsText([6, 7], 'all year')).toBe('June and July');
    expect(monthsText([1, 3, 5], 'all year')).toBe('January, March and May');
    expect(monthsText([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 'all year')).toBe('all year');
    expect(monthsText([], 'all year')).toBe('');
  });

  it('splits a How to spot row on its first colon', () => {
    expect(splitRow('Best time: 6 to 9 am, when hornbills fly: often in pairs.')).toEqual({
      label: 'Best time',
      text: '6 to 9 am, when hornbills fly: often in pairs.',
    });
    expect(splitRow('Go early and stay quiet.')).toEqual({ label: null, text: 'Go early and stay quiet.' });
    expect(splitRow(': no label')).toEqual({ label: null, text: ': no label' });
  });

  it('lists parks best first: best chance, then confirmed, likely and unconfirmed, then name', () => {
    const names: Record<string, string> = { a: 'Aralam', p: 'Periyar', t: 'Thattekad', w: 'Wayanad' };
    const rows = [
      { park: 'w', status: 'unconfirmed' as const },
      { park: 'a', status: 'unconfirmed' as const },
      { park: 'p', status: 'likely' as const },
      { park: 't', status: 'confirmed' as const },
    ];
    expect(orderParks(rows, 'w', (s) => names[s]).map((r) => r.park)).toEqual(['w', 't', 'p', 'a']);
    expect(orderParks(rows, null, (s) => names[s]).map((r) => r.park)).toEqual(['t', 'p', 'a', 'w']);
  });

  it('puts official ways first and riskier ways last', () => {
    const ways = [
      { id: 1, risky: false, link: null },
      { id: 2, risky: true, link: null },
      { id: 3, risky: false, link: { value: 'x' } },
      { id: 4, risky: false, link: null },
    ];
    expect(orderWays(ways).map((w) => w.id)).toEqual([3, 1, 4, 2]);
  });

  it('never puts a way at a park with no source first (owner, 6 Dec 2026)', () => {
    const ways = [
      { id: 1, risky: false, link: { value: 'x' }, park: 'k' },
      { id: 2, risky: false, link: null, park: 'p' },
      { id: 3, risky: true, link: null, park: null },
      { id: 4, risky: false, link: null, park: null },
    ];
    const unsourced = (park: string) => park === 'k';
    expect(orderWays(ways, unsourced).map((w) => w.id)).toEqual([2, 4, 1, 3]);
  });

  it('puts the chosen park first, then the best chance (walkthrough item 3)', () => {
    const names: Record<string, string> = { a: 'Aralam', p: 'Periyar', t: 'Thattekad' };
    const rows = [
      { park: 'a', status: 'unconfirmed' as const },
      { park: 'p', status: 'likely' as const },
      { park: 't', status: 'confirmed' as const },
    ];
    expect(orderParks(rows, 't', (s) => names[s], 'a').map((r) => r.park)).toEqual(['a', 't', 'p']);
  });
});

describe('best chance (owner, 6 Dec 2026)', () => {
  const name = (s: string) => s;
  const gbif = (records: number) => ({ records, observers: null });
  it('picks a confirmed park first, the editor\'s pick if it is confirmed', () => {
    const links = [
      { park: 'b', status: 'confirmed' as const, evidence: gbif(2), also: null },
      { park: 'c', status: 'confirmed' as const, evidence: gbif(50), also: null },
      { park: 'd', status: 'likely' as const, evidence: gbif(200), also: null },
    ];
    expect(bestPark(links, 'b', name)?.park).toBe('b');
    expect(bestPark(links, 'd', name)?.park).toBe('c');
    expect(bestPark(links, null, name)?.park).toBe('c');
  });
  it('then the "probably here" park with the most records, never one with no source', () => {
    const links = [
      { park: 'k', status: 'unconfirmed' as const, evidence: null, also: null },
      { park: 'p', status: 'likely' as const, evidence: gbif(4), also: null },
      { park: 't', status: 'likely' as const, evidence: gbif(9), also: null },
      { park: 's', status: 'likely' as const, evidence: { records: null, observers: null }, also: null },
    ];
    // The Indian bullfrog case: the editor named a park with no source.
    expect(bestPark(links, 'k', name)?.park).toBe('t');
    // A tie goes to the editor's pick.
    expect(bestPark([links[1], { ...links[2], evidence: gbif(4) }], 't', name)?.park).toBe('t');
    // Community records count by their records, like GBIF.
    expect(bestPark([links[1], { park: 'x', status: 'likely' as const, evidence: { records: 3, observers: 3 }, also: null }], null, name)?.park).toBe('p');
  });
  it('breaks a tie between confirmed parks with no counts by the larger park, then the name', () => {
    const report = { records: null, observers: null };
    const links = [
      { park: 'eravikulam', status: 'confirmed' as const, evidence: report, also: null },
      { park: 'periyar', status: 'confirmed' as const, evidence: report, also: null },
      { park: 'parambikulam', status: 'confirmed' as const, evidence: report, also: null },
    ];
    const size = (s: string) => ({ eravikulam: 10, periyar: 17, parambikulam: 14 })[s] ?? 0;
    expect(bestPark(links, null, name, size)?.park).toBe('periyar');
    expect(bestPark(links, null, name)?.park).toBe('eravikulam'); // no sizes: the name decides
    expect(bestPark(links, 'parambikulam', name, size)?.park).toBe('parambikulam'); // the editor's pick still wins
  });
  it('ranks an eBird count by its checklists, beside GBIF records (step E1)', () => {
    // eBird: records is the number of sampled checklists that include the bird; observers is never the count.
    const ebird = (checklists: number, observers: number, sampled = 40) => ({ kind: 'ebird', records: checklists, observers, sampled });
    // The peafowl: 39 of 68 checklists at Chulannur beat 25 of 40 at Parambikulam, both confirmed.
    const peafowl = [
      { park: 'parambikulam', status: 'confirmed' as const, evidence: ebird(25, 20), also: null },
      { park: 'chulannur', status: 'confirmed' as const, evidence: ebird(39, 26, 68), also: null },
      { park: 'chinnar', status: 'confirmed' as const, evidence: ebird(14, 11), also: null },
    ];
    expect(bestPark(peafowl, null, name)?.park).toBe('chulannur');
    // Beside GBIF: the larger count wins, whichever source it comes from.
    const mixed = (g: number, e: number) => [
      { park: 'g', status: 'likely' as const, evidence: gbif(g), also: null },
      { park: 'e', status: 'likely' as const, evidence: ebird(e, 2), also: null },
    ];
    expect(bestPark(mixed(12, 3), null, name)?.park).toBe('g');
    expect(bestPark(mixed(2, 3), null, name)?.park).toBe('e');
    // A confirmed link that rests on a report and eBird together counts eBird's checklists.
    const both = [
      { park: 'r', status: 'confirmed' as const, evidence: { records: null, observers: null }, also: ebird(4, 2) },
      { park: 's', status: 'confirmed' as const, evidence: gbif(3), also: null },
    ];
    expect(bestPark(both, null, name)?.park).toBe('r');
  });
  it('gives none when no park has a source, so the panel says "No best park yet"', () => {
    expect(bestPark([{ park: 'k', status: 'unconfirmed' as const, evidence: null, also: null }], 'k', name)).toBeNull();
    expect(bestPark([], null, name)).toBeNull();
  });
});
