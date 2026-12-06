// Fetch step 2 (photos): Commons metadata, the licence allow-list and image sizes, on recorded-shape fixtures.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterAll, describe, expect, it } from 'vitest';
import { fact, Photo } from '../../scripts/data/schema.mjs';
import {
  choosePhoto,
  downloadUrls,
  fileTitle,
  normaliseLicence,
  parseImageInfo,
  parsePageImages,
  photoFact,
  readAuthor,
  shortAuthor,
  shortCredit,
  screenAuthors,
  stripEmails,
  stripHtml,
  writeSizes,
} from '../../scripts/fetch/photos.mjs';

const fixture = (name: string) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'));
const lic = (License: string, LicenseShortName = '', LicenseUrl = '') => ({
  License: { value: License },
  LicenseShortName: { value: LicenseShortName },
  ...(LicenseUrl ? { LicenseUrl: { value: LicenseUrl } } : {}),
});

describe('names and text', () => {
  it('writes file titles the way MediaWiki does', () => {
    expect(fileTitle('Elephas_maximus_(Bandipur).jpg')).toBe('File:Elephas maximus (Bandipur).jpg');
    expect(fileTitle('File:great hornbill.jpg')).toBe('File:Great hornbill.jpg');
    expect(fileTitle('')).toBeNull();
  });

  it('strips HTML from author names', () => {
    expect(stripHtml('<a href="//commons.wikimedia.org/wiki/User:Yathin_sk" title="User:Yathin sk">Yathin S Krishnappa</a>')).toBe('Yathin S Krishnappa');
    expect(stripHtml('<bdi><a href="x"><span title="Scottish wildlife photographer">Charles J. Sharp</span></a></bdi>')).toBe('Charles J. Sharp');
    expect(stripHtml('Tom &amp; Jerry&#39;s <b>photo</b>\n')).toBe("Tom & Jerry's photo");
  });

  it('prefers the required attribution over the author field', () => {
    expect(readAuthor({ Attribution: { value: 'Charles James Sharp' }, Artist: { value: 'Charles J. Sharp' } })).toMatchObject({ ok: true, author: 'Charles James Sharp', short: 'Charles James Sharp' });
    expect(readAuthor({})).toMatchObject({ ok: false });
  });

  it('takes email addresses out of credits, in every common form', () => {
    // The Malabar trogon credit as Commons gives it (HTML-escaped angle brackets).
    expect(readAuthor({ Artist: { value: 'Male_Malabar_Trogon.jpg: Cks3976 (Subramanya CK &lt;subramanya AT walkinthewild.net&gt;) derivative work: Praveenp' } })).toEqual({
      ok: true,
      author: 'Male_Malabar_Trogon.jpg: Cks3976 (Subramanya CK) derivative work: Praveenp',
      short: 'Cks3976 (Subramanya CK), edited by Praveenp',
    });
    expect(stripEmails('Jane Doe (jane.doe@example.org)')).toBe('Jane Doe');
    expect(stripEmails('Jane Doe <mailto:jane@example.org>, 2019')).toBe('Jane Doe, 2019');
    expect(stripEmails('A. Person, a.person [at] mail [dot] co [dot] in')).toBe('A. Person');
    expect(stripEmails('B. Roy, broy(at)example(dot)com')).toBe('B. Roy');
    // Ordinary words are left alone.
    expect(stripEmails('Photo taken at Thattekad. Copyright J. Roy')).toBe('Photo taken at Thattekad. Copyright J. Roy');
    expect(stripEmails('N. A. Nameer')).toBe('N. A. Nameer');
    expect(stripEmails('Karthickbala at ta.wikipedia')).toBe('Karthickbala at ta.wikipedia');
    expect(readAuthor({ Artist: { value: 'mail@example.org' } })).toMatchObject({ ok: false });
  });
});

describe('long credits', () => {
  // Shape of the Malabar whistling thrush credit: a licence notice in a table, with an email address.
  const long =
    '<table class="toccolours"><tbody><tr><td><a href="https://upload.wikimedia.org/x.jpg" class="internal">This Photo</a> was taken by ' +
    '<i><b><span class="licensetpl_attr"><a href="//commons.wikimedia.org/wiki/User:Tagooty">Timothy A. Gonsalves</a></span></b></i>. ' +
    'Feel free to use my photos, but please mention me as the author. I would much appreciate if you send me an email ' +
    '<a href="mailto:photographer@example.org">photographer@example.org</a> or write on <a href="x">my talk page</a>, for my information. ' +
    'Please contact me before commercial use. ' + 'Please do not upload an edited image here without consulting me. '.repeat(6) + '</td></tr></tbody></table>';

  it('keeps a long credit in full and adds a short one', () => {
    const r = readAuthor({ Artist: { value: long } });
    expect(r).toMatchObject({ ok: true, short: 'Timothy A. Gonsalves' });
    expect((r as any).author.length).toBeGreaterThan(300);
    expect((r as any).author).toContain('Feel free to use my photos');
    expect((r as any).author).not.toMatch(/@|example\.org/);
  });

  it('puts the short credit and the full credit on the photo fact', () => {
    const r = readAuthor({ Artist: { value: long } }) as any;
    const info = { ok: true, file_page: 'https://commons.wikimedia.org/wiki/File:X.jpg', author: r.author, author_short: r.short, licence: 'CC BY-SA 4.0', licence_url: 'https://creativecommons.org/licenses/by-sa/4.0' };
    const f = photoFact({ title: 'File:X.jpg', from: 'Image on Wikidata item Q1', info }, '2026-12-05');
    expect(f.value.credit_short).toBe('Timothy A. Gonsalves, CC BY-SA 4.0');
    expect(f.value.author).toBe(r.author);
    expect(fact(Photo).safeParse(f).success).toBe(true);
  });

  it('cuts a long plain credit at a clause or a word, never mid-word, with no email', () => {
    expect(shortAuthor('Jane Doe')).toBe('Jane Doe');
    expect(shortAuthor('Jane Doe. Please contact me before any commercial use of this file, thank you very much indeed.')).toBe('Jane Doe');
    const cut = shortAuthor('Anna Maria Fernandez de la Cruz Villanueva Montgomery-Smithson Hartley-Wright Junior the Third');
    expect(cut.endsWith('…')).toBe(true);
    expect(cut.length).toBeLessThanOrEqual(61);
    expect('Anna Maria Fernandez de la Cruz Villanueva Montgomery-Smithson Hartley-Wright Junior the Third').toContain(cut.slice(0, -1));
    expect(cut.slice(0, -1)).toMatch(/\w$/);
    expect(shortAuthor('No machine-readable author provided. Jane Doe assumed (based on copyright claims).')).toBe('Jane Doe');
    expect(shortCredit('Jane Doe', 'CC BY 4.0')).toBe('Jane Doe, CC BY 4.0');
  });

  it('a short photo fact still validates without a short credit field being required', () => {
    const v = { file_page: 'https://commons.wikimedia.org/wiki/File:X.jpg', author: 'A', licence: 'CC0 1.0' };
    expect(Photo.safeParse(v).success).toBe(true);
  });
});

describe('licence allow-list', () => {
  it('accepts CC0, public domain, CC BY and CC BY-SA in the form the build expects', () => {
    expect(normaliseLicence(lic('cc-by-sa-3.0', 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0'))).toEqual({ ok: true, licence: 'CC BY-SA 3.0', licence_url: 'https://creativecommons.org/licenses/by-sa/3.0' });
    expect(normaliseLicence(lic('cc-by-2.0', 'CC BY 2.0', '//creativecommons.org/licenses/by/2.0'))).toMatchObject({ licence: 'CC BY 2.0', licence_url: 'https://creativecommons.org/licenses/by/2.0' });
    expect(normaliseLicence(lic('cc-by-sa-3.0-de', 'CC BY-SA 3.0 de', 'https://creativecommons.org/licenses/by-sa/3.0/de'))).toMatchObject({ licence: 'CC BY-SA 3.0 DE' });
    expect(normaliseLicence(lic('cc0', 'CC0'))).toEqual({ ok: true, licence: 'CC0 1.0' });
    expect(normaliseLicence(lic('pd', 'Public domain'))).toEqual({ ok: true, licence: 'Public domain' });
  });

  it('refuses everything else, with a reason', () => {
    expect(normaliseLicence(lic('cc-by-nc-sa-4.0', 'CC BY-NC-SA 4.0'))).toMatchObject({ ok: false, reason: expect.stringMatching(/CC BY-NC-SA 4.0/) });
    expect(normaliseLicence(lic('gfdl', 'GFDL'))).toMatchObject({ ok: false });
    expect(normaliseLicence(lic('cc-by-nd-4.0', 'CC BY-ND 4.0'))).toMatchObject({ ok: false });
    expect(normaliseLicence({})).toMatchObject({ ok: false });
    expect(normaliseLicence(lic('cc-by-4.0', 'CC BY 4.0'))).toMatchObject({ ok: false, reason: expect.stringMatching(/no licence link/) });
  });
});

describe('Commons answers', () => {
  const requested = [
    'File:Elephas maximus (Bandipur).jpg',
    'File:Bengal tiger (Panthera tigris tigris) female 3 crop.jpg',
    'File:Example non-commercial.jpg',
    'File:Missing example.jpg',
    'File:Great hornbill Photograph by Shantanu Kuveskar.jpg',
  ];
  const infos = parseImageInfo(fixture('commons-imageinfo.json'), requested);

  it('reads author, licence and file page', () => {
    expect(infos.get(requested[0])).toMatchObject({
      ok: true,
      author: 'Yathin S Krishnappa',
      licence: 'CC BY-SA 3.0',
      licence_url: 'https://creativecommons.org/licenses/by-sa/3.0',
      file_page: 'https://commons.wikimedia.org/wiki/File:Elephas_maximus_(Bandipur).jpg',
    });
    expect(infos.get(requested[1])).toMatchObject({ ok: true, author: 'Charles James Sharp', licence: 'CC BY-SA 4.0' });
  });

  it('rejects refused licences and missing files with reasons', () => {
    expect(infos.get(requested[2])).toMatchObject({ ok: false, reason: expect.stringMatching(/not CC0, public domain, CC BY or CC BY-SA/) });
    expect(infos.get(requested[3])).toMatchObject({ ok: false, reason: 'file not found on Wikimedia Commons' });
  });

  it('refuses a credit that would put a scientific name on screen', () => {
    const m = new Map([['File:A.jpg', { title: 'File:A.jpg', ok: true, author: 'Photo of Elephas maximus by A. Person' }], ['File:B.jpg', { title: 'File:B.jpg', ok: true, author: 'A. Person' }]]);
    screenAuthors(m, ['Elephas maximus']);
    expect(m.get('File:A.jpg')).toMatchObject({ ok: false, reason: expect.stringMatching(/scientific name/) });
    expect(m.get('File:B.jpg')?.ok).toBe(true);
  });

  it('takes the first acceptable candidate and lists the rejected ones', () => {
    const { chosen, rejected } = choosePhoto(
      [
        { title: requested[2], from: 'Image on Wikidata item Q1' },
        { title: requested[0], from: 'Lead image of the English Wikipedia article "Asian elephant"' },
      ],
      infos,
    );
    expect(chosen?.title).toBe(requested[0]);
    expect(rejected).toEqual([{ file: requested[2], from: 'Image on Wikidata item Q1', reason: expect.any(String) }]);
    expect(choosePhoto([{ title: requested[3], from: 'x' }], infos).chosen).toBeNull();
  });

  it('builds a sourced photo fact the schema accepts', () => {
    const { chosen } = choosePhoto([{ title: requested[0], from: 'Image on Wikidata item Q133006' }], infos);
    const f = photoFact(chosen, '2026-12-05');
    expect(fact(Photo).safeParse(f).success).toBe(true);
    expect(f.source).toEqual({ name: 'Wikimedia Commons', url: f.value.file_page, licence: 'CC BY-SA 3.0', retrieved: '2026-12-05' });
  });

  it('downloads the standard-width thumbnail first, without tracking parameters', () => {
    const urls = downloadUrls(infos.get(requested[0]));
    expect(urls[0]).toBe('https://thumb.wikimedia.org/wikipedia/commons/thumb/9/98/Elephas_maximus_%28Bandipur%29.jpg/1280px-Elephas_maximus_%28Bandipur%29.jpg');
    expect(urls[1]).toMatch(/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/thumb\//);
    expect(urls.at(-1)).toBe('https://upload.wikimedia.org/wikipedia/commons/9/98/Elephas_maximus_%28Bandipur%29.jpg');
    expect(urls.every((u: string) => !u.includes('?'))).toBe(true);
    // Large thumbnails come before the original, which Wikimedia sometimes refuses with HTTP 429.
    expect(urls.at(-2)).toBe('https://upload.wikimedia.org/wikipedia/commons/thumb/9/98/Elephas_maximus_%28Bandipur%29.jpg/500px-Elephas_maximus_%28Bandipur%29.jpg');
  });

  it('reads free lead images from Wikipedia', () => {
    const m = parsePageImages(fixture('wikipedia-pageimages.json'), ['Asian elephant', 'Tiger', 'Not there']);
    expect(m.get('Asian elephant')).toBe('File:Elephas maximus (Bandipur).jpg');
    expect(m.get('Tiger')).toBe('File:Bengal tiger (Panthera tigris tigris) female 3 crop.jpg');
    expect(m.has('Not there')).toBe(false);
  });
});

describe('image sizes', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ctn-photos-'));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('writes 128, 480 and 1200 px wide WebP files and never enlarges', async () => {
    const big = await sharp({ create: { width: 2000, height: 1000, channels: 3, background: '#557744' } }).jpeg().toBuffer();
    const sizes = await writeSizes(big, dir, 'test-animal');
    expect(sizes.map((s: { width: number }) => s.width)).toEqual([128, 480, 1200]);
    const meta = await sharp(join(dir, 'test-animal-480.webp')).metadata();
    expect(meta).toMatchObject({ format: 'webp', width: 480, height: 240 });
    const small = await sharp({ create: { width: 600, height: 400, channels: 3, background: '#000' } }).png().toBuffer();
    const s2 = await writeSizes(small, dir, 'small');
    expect(s2.map((s: { width: number }) => s.width)).toEqual([128, 480, 600]);
  });
});
