// GOA COPY (task G4) of scripts/fetch/photos.mjs, based on the Kerala version of 5 Dec 2026 17:07 (the one that
// stores both the full credit and credit_short and no longer rejects long author text). Changes: imports point at
// the repo's scripts/, DEFAULT_ROOT is states/goa (photos go to states/goa/public/photos/), and an animal that
// already has photos in the repo's public/photos/ (shared with Kerala, same slug) is not fetched again: its photo
// fact is copied from Kerala's data/sources/commons.json and reported as "shared".
// Fetch step 2 of 4 (build plan T06): one photo per animal from Wikimedia Commons.
// Candidates, in order: the image(s) on the animal's Wikidata item (from wikidata-report.json), then the
// lead image of its English Wikipedia article. For each, read author, licence short name, licence URL and
// file page from the Commons API. Accept only CC0, public domain, CC BY and CC BY-SA. Download once,
// write 128, 480 and 1200 px wide WebP files to public/photos/, and data/sources/commons.json.
//
// A failed download keeps the previous photo and credit. New files are staged and copied into place only
// after the data build accepts the new snapshot, so a photo and its credit never get out of step.
// Usage: node scripts/fetch/photos.mjs [--root <dir>] [--only slug,slug]
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { plainCredit } from '../../../../scripts/data/build-data.mjs';
import { PHOTO_LICENCE_PATTERN, PHOTO_SIZES, SourceSnapshot } from '../../../../scripts/data/schema.mjs';
import {
  exitUnreachable,
  isMain,
  keralaSourcesDir,
  loadCurated,
  newBuildErrors,
  sharedPhotosDir,
  parseArgs,
  readJson,
  sourcesDir,
  today,
  writeJsonAtomic,
} from './lib/common.mjs';
import { HttpError, NetworkError, createClient, ensureProxySupport } from '../../../../scripts/fetch/lib/http.mjs';

export const COMMONS_API = 'https://commons.wikimedia.org/w/api.php';
export const WIKIPEDIA_API = 'https://en.wikipedia.org/w/api.php';
/** Wikimedia serves thumbnails only at standard widths; 1280 is the one just above our largest size. */
export const THUMB_WIDTH = 1280;
export const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/tiff'];
/** A short credit (author name and licence) is cut to about this many characters, at a word boundary. */
export const SHORT_CREDIT_AUTHOR_MAX = 60;

const SNAPSHOT_META = { source: 'Wikimedia Commons', licence: 'Per file: CC0, public domain, CC BY or CC BY-SA' };

// ---------------------------------------------------------------- parsing

/** "File:Great_hornbill.jpg", "great hornbill.jpg" -> "File:Great hornbill.jpg" (MediaWiki title form). */
export function fileTitle(name) {
  let n = String(name ?? '').trim().replace(/^(file|image):/i, '').replace(/_/g, ' ').replace(/\s+/g, ' ');
  if (!n) return null;
  n = n[0].toUpperCase() + n.slice(1);
  return `File:${n}`;
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '-', mdash: '-' };

/** Plain text from the HTML Commons returns for authors: tags removed, entities decoded, spaces collapsed. */
export function stripHtml(html) {
  return String(html ?? '')
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, e) => ENTITIES[e.toLowerCase()] ?? m)
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:)])/g, '$1')
    .replace(/\(\s+/g, '(')
    .trim();
}

const meta = (m, key) => stripHtml(m?.[key]?.value ?? '');

/**
 * Commons licence metadata -> one of the licence names the build accepts, or a reason to reject.
 * Reads the machine code (`License`, such as "cc-by-sa-4.0", "cc0", "pd") first, the short name second.
 */
export function normaliseLicence(m) {
  const code = meta(m, 'License').toLowerCase();
  const short = meta(m, 'LicenseShortName');
  let licence = null;
  if (/^cc0(-1\.0)?$/.test(code)) licence = 'CC0 1.0';
  else if (/^pd\b|^public domain$/.test(code)) licence = 'Public domain';
  else {
    const c = /^cc-by(-sa)?-([1-4]\.[05])(?:-([a-z]{2,3}))?$/.exec(code);
    if (c) licence = `CC BY${c[1] ? '-SA' : ''} ${c[2]}${c[3] ? ` ${c[3].toUpperCase()}` : ''}`;
  }
  if (!licence && !code) {
    if (/^CC0( 1\.0)?$/i.test(short)) licence = 'CC0 1.0';
    else if (/^public domain$/i.test(short)) licence = 'Public domain';
    else {
      const s = /^CC BY(-SA)? ([1-4]\.[05])(?: ([A-Za-z]{2,3}))?$/i.exec(short);
      if (s) licence = `CC BY${s[1] ? '-SA' : ''} ${s[2]}${s[3] ? ` ${s[3].toUpperCase()}` : ''}`;
    }
  }
  if (!licence || !PHOTO_LICENCE_PATTERN.test(licence)) {
    return { ok: false, reason: `licence "${short || code || 'none'}" is not CC0, public domain, CC BY or CC BY-SA` };
  }
  let url = meta(m, 'LicenseUrl');
  if (url.startsWith('//')) url = `https:${url}`;
  if (url.startsWith('http://')) url = `https://${url.slice(7)}`;
  if (!/^https:\/\/\S+$/.test(url)) url = '';
  if (licence.startsWith('CC BY') && !url) return { ok: false, reason: `licence ${licence} has no licence link` };
  return { ok: true, licence, ...(url ? { licence_url: url } : {}) };
}

// " AT " and " DOT " count only in capitals, so "Karthickbala at ta.wikipedia" stays as it is.
const AT = String.raw`(?:@|\s*[\[({]\s*[aA][tT]\s*[\])}]\s*|\s+AT\s+)`;
const DOT = String.raw`(?:\.|\s*[\[({]\s*[dD][oO][tT]\s*[\])}]\s*|\s+DOT\s+)`;
/** An email address, also written "name AT host.org" or "name [at] host [dot] org", with any brackets around it. */
const EMAIL = new RegExp(String.raw`[<(\[]?\s*(?:[mM][aA][iI][lL][tT][oO]:)?[\w.+-]+${AT}[\w-]+(?:${DOT}[\w-]+)+\s*[>)\]]?`, 'g');

/**
 * Credit text with email addresses taken out. Commons authors sometimes put their address in the credit
 * ("Subramanya CK <subramanya AT walkinthewild.net>"); the site shows names only.
 */
export function stripEmails(text) {
  return String(text ?? '')
    .replace(EMAIL, ' ')
    .replace(/\(\s*\)|\[\s*\]|<\s*>/g, ' ')
    .replace(/\s+([,.;:)])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .replace(/[\s,;:]+$/, '')
    .trim();
}

/**
 * A short author name for display under the photo, cut cleanly: never in the middle of a word, never with
 * an email address. Uses the name Commons marks as the attribution (class "licensetpl_attr") when the author
 * field is a long licence notice, else the first sentence or clause of the plain text, else the first words.
 * @param {string} full plain credit text (emails already removed) @param {string} [html] the raw Commons HTML
 */
export function shortAuthor(full, html = '') {
  const marked = /<span[^>]*class="[^"]*\blicensetpl_attr\b[^"]*"[^>]*>([\s\S]*?)<\/span>/i.exec(String(html ?? ''));
  let text = stripEmails(marked ? stripHtml(marked[1]) : full);
  text = plainCredit(text);
  const max = SHORT_CREDIT_AUTHOR_MAX;
  if (text.length <= max) return text;
  // First sentence or clause that fits: stop at ". ", "; ", " - " or " | ".
  const clause = text.split(/(?<=[.!?])\s+|\s*[;|]\s*|\s+-\s+/)[0].replace(/[\s,;:.]+$/, '');
  if (clause && clause.length <= max) return clause;
  const cut = text.slice(0, max + 1);
  const at = cut.lastIndexOf(' ');
  const words = (at > 20 ? cut.slice(0, at) : text.slice(0, max)).replace(/[\s,;:.(\-]+$/, '');
  return `${words}…`;
}

/** The display credit: short author name and licence, such as "Timothy A. Gonsalves, CC BY-SA 4.0". */
export function shortCredit(author, licence) {
  return `${author}, ${licence}`;
}

/**
 * The credit line: the file's required attribution if it has one, else its author. Email addresses are taken
 * out. The full text is always kept, however long (owner's decision, 5 Dec 2026): `short` is the cut version.
 */
export function readAuthor(m) {
  const html = m?.Attribution?.value || m?.Artist?.value || '';
  const author = stripEmails(meta(m, 'Attribution') || meta(m, 'Artist'));
  if (!author) return { ok: false, reason: 'no author named on the file page' };
  const short = shortAuthor(author, html);
  return { ok: true, author, short: short || author.slice(0, SHORT_CREDIT_AUTHOR_MAX) };
}

/** One page of a Commons imageinfo answer -> what we need, or why it cannot be used. */
export function readImageInfo(page) {
  const title = page?.title ?? null;
  if (!page || page.missing || page.invalid) return { title, ok: false, reason: 'file not found on Wikimedia Commons' };
  const ii = page.imageinfo?.[0];
  if (!ii) return { title, ok: false, reason: 'Commons returned no file information' };
  if (!ALLOWED_MIME.includes(ii.mime)) return { title, ok: false, reason: `file type ${ii.mime} is not a photo format we use` };
  const lic = normaliseLicence(ii.extmetadata);
  if (!lic.ok) return { title, ok: false, reason: lic.reason };
  const au = readAuthor(ii.extmetadata);
  if (!au.ok) return { title, ok: false, reason: au.reason };
  const filePage = String(ii.descriptionurl ?? '').replace(/^http:\/\//, 'https://');
  if (!filePage.startsWith('https://commons.wikimedia.org/')) return { title, ok: false, reason: 'the file page is not on Wikimedia Commons' };
  return {
    title,
    ok: true,
    file_page: filePage,
    author: au.author,
    author_short: au.short,
    licence: lic.licence,
    ...(lic.licence_url ? { licence_url: lic.licence_url } : {}),
    mime: ii.mime,
    width: ii.width,
    height: ii.height,
    sha1: ii.sha1,
    thumburl: ii.thumburl ?? null,
    url: ii.url ?? null,
  };
}

/** Commons answer -> Map(requested title -> info), following the "normalized" list. */
export function parseImageInfo(json, requested) {
  const pages = new Map((json?.query?.pages ?? []).map((p) => [p.title, p]));
  const norm = new Map((json?.query?.normalized ?? []).map((n) => [n.from, n.to]));
  const out = new Map();
  for (const t of requested) out.set(t, readImageInfo(pages.get(norm.get(t) ?? t) ?? { title: t, missing: true }));
  return out;
}

/** Wikipedia pageimages answer -> Map(requested title -> "File:…" of the free lead image). */
export function parsePageImages(json, requested) {
  const q = json?.query ?? {};
  const norm = new Map((q.normalized ?? []).map((n) => [n.from, n.to]));
  const redir = new Map((q.redirects ?? []).map((n) => [n.from, n.to]));
  const pages = new Map((q.pages ?? []).map((p) => [p.title, p]));
  const out = new Map();
  for (const t of requested) {
    let k = norm.get(t) ?? t;
    k = redir.get(k) ?? k;
    const img = pages.get(k)?.pageimage;
    if (img) out.set(t, fileTitle(img));
  }
  return out;
}

/** Download addresses for a file, best first, without tracking parameters. */
export function downloadUrls(info) {
  const clean = (u) => (u ? u.split('?')[0] : null);
  const thumb = clean(info.thumburl);
  const urls = [thumb];
  if (thumb && thumb.startsWith('https://thumb.wikimedia.org/')) urls.push(thumb.replace('https://thumb.wikimedia.org/', 'https://upload.wikimedia.org/'));
  // GOA ADDITION: a file narrower than the thumbnail width gets the original as its "thumb", and upload.wikimedia.org
  // answered 429 for originals while standard-width thumbnails were served. Try constructed thumbnails first.
  const orig = clean(info.url);
  const m = orig && /^(https:\/\/upload\.wikimedia\.org\/wikipedia\/commons)\/([0-9a-f]\/[0-9a-f]{2})\/([^/]+)$/.exec(orig);
  if (m && !/\.(png|tiff?)$/i.test(m[3])) for (const w of [1280, 960, 500]) urls.push(`${m[1]}/thumb/${m[2]}/${m[3]}/${w}px-${m[3]}`);
  urls.push(orig);
  return [...new Set(urls.filter(Boolean))];
}

/**
 * The site never shows scientific names, and the build fails if one appears in a credit. Marks files whose
 * author text contains one as not usable (mutates and returns the map).
 * @param {Map<string, any>} infos @param {string[]} scientificNames
 */
export function screenAuthors(infos, scientificNames) {
  const names = scientificNames.map((n) => n.toLowerCase()).filter(Boolean);
  for (const [title, info] of infos) {
    if (!info.ok) continue;
    const hit = names.find((n) => info.author.toLowerCase().includes(n));
    if (hit) infos.set(title, { title, ok: false, reason: `the author text contains a scientific name ("${hit}"), which the site does not show` });
  }
  return infos;
}

/**
 * Picks the first acceptable candidate. Returns the choice and every rejection with its reason.
 * @param {{ title: string, from: string }[]} candidates
 * @param {Map<string, any>} infos
 */
export function choosePhoto(candidates, infos) {
  const rejected = [];
  for (const c of candidates) {
    const info = infos.get(c.title);
    if (info?.ok) return { chosen: { ...c, info }, rejected };
    rejected.push({ file: c.title, from: c.from, reason: info?.reason ?? 'no information' });
  }
  return { chosen: null, rejected };
}

/** The sourced photo fact the build merges. */
export function photoFact(chosen, retrieved) {
  const { info } = chosen;
  return {
    value: { file_page: info.file_page, author: info.author, credit_short: shortCredit(info.author_short ?? info.author, info.licence), licence: info.licence, ...(info.licence_url ? { licence_url: info.licence_url } : {}) },
    status: 'sourced',
    basis: `${chosen.from}; author and licence read from the Commons file page.`,
    source: { name: 'Wikimedia Commons', url: info.file_page, licence: info.licence, retrieved },
  };
}

// ---------------------------------------------------------------- images

export async function writeSizes(bytes, dir, slug) {
  mkdirSync(dir, { recursive: true });
  const base = sharp(bytes, { failOn: 'error' }).rotate();
  const out = [];
  for (const size of PHOTO_SIZES) {
    const file = join(dir, `${slug}-${size}.webp`);
    const info = await base
      .clone()
      .resize({ width: size, withoutEnlargement: true })
      .webp({ quality: size <= 128 ? 70 : 78, effort: 5 })
      .toFile(file);
    out.push({ size, width: info.width, height: info.height, bytes: info.size });
  }
  return out;
}

// ---------------------------------------------------------------- fetching

const chunks = (xs, n) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));

async function leadImages(client, titles) {
  const out = new Map();
  for (const part of chunks([...new Set(titles)], 50)) {
    const params = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', prop: 'pageimages', piprop: 'name', pilicense: 'free', titles: part.join('|') });
    for (const [k, v] of parsePageImages(await client.json(`${WIKIPEDIA_API}?${params}`), part)) out.set(k, v);
  }
  return out;
}

async function imageInfos(client, titles) {
  const out = new Map();
  for (const part of chunks([...new Set(titles)], 40)) {
    const params = new URLSearchParams({
      action: 'query',
      format: 'json',
      formatversion: '2',
      prop: 'imageinfo',
      iiprop: 'url|size|sha1|mime|extmetadata',
      iiurlwidth: String(THUMB_WIDTH),
      iiextmetadatalanguage: 'en',
      iiextmetadatafilter: 'Artist|Attribution|LicenseShortName|LicenseUrl|License',
      titles: part.join('|'),
    });
    for (const [k, v] of parseImageInfo(await client.json(`${COMMONS_API}?${params}`), part)) out.set(k, v);
  }
  return out;
}

async function download(client, info, deadHosts) {
  let last = null;
  for (const url of downloadUrls(info)) {
    const host = new URL(url).host;
    if (deadHosts.has(host)) continue;
    try {
      return await client.buffer(url);
    } catch (e) {
      // Skip a host for the rest of the run only when it cannot be reached at all (blocked or unknown),
      // not after a dropped connection.
      if (e instanceof NetworkError && /proxy refused|did not resolve/.test(e.detail)) deadHosts.add(host);
      last = e;
    }
  }
  throw last ?? new Error('no download address');
}

export async function run({ root, only, client, log = console.log }) {
  const dir = sourcesDir(root);
  const curated = loadCurated(root, only);
  const wd = readJson(join(dir, 'wikidata-report.json'));
  if (!wd) throw new Error('data/sources/wikidata-report.json is missing. Run scripts/fetch/wikidata.mjs first');
  const previous = readJson(join(dir, 'commons.json'));
  const prevReport = readJson(join(dir, 'commons-report.json'));
  const retrieved = today();
  const photosDir = join(root, 'public', 'photos');
  // Staged outside the repo, so a half-finished run never shows up in public/ or in Git.
  const staging = mkdtempSync(join(tmpdir(), 'ctn-photos-'));

  // Animals shared with Kerala: same slug, same photo. Copy the photo fact; never download again.
  const keralaCommons = readJson(join(keralaSourcesDir, 'commons.json'));
  const sharedFor = (slug) => PHOTO_SIZES.every((s) => existsSync(join(sharedPhotosDir, `${slug}-${s}.webp`))) && keralaCommons?.animals?.[slug]?.photo;
  // Candidates per animal (none are looked up for shared animals).
  const titlesFor = new Map();
  const toFetch = curated.animals.filter((a) => !sharedFor(a.slug));
  const enwiki = toFetch.map((a) => wd.animals?.[a.slug]?.enwiki?.title).filter(Boolean);
  const lead = enwiki.length ? await leadImages(client, enwiki) : new Map();
  for (const a of toFetch) {
    const r = wd.animals?.[a.slug];
    const list = [];
    for (const img of r?.images ?? []) list.push({ title: fileTitle(img), from: `Image on Wikidata item ${r.wikidata_id}` });
    const l = r?.enwiki?.title ? lead.get(r.enwiki.title) : null;
    if (l) list.push({ title: l, from: `Lead image of the English Wikipedia article "${r.enwiki.title}"` });
    titlesFor.set(a.slug, list.filter((c, i) => c.title && list.findIndex((d) => d.title === c.title) === i));
  }
  const infos = screenAuthors(
    await imageInfos(client, [...titlesFor.values()].flat().map((c) => c.title)),
    loadCurated(root).animals.map((a) => a.scientific_name),
  );

  const snapshot = { ...SNAPSHOT_META, retrieved, animals: {} };
  const report = { retrieved, animals: {} };
  const staged = [];
  const deadHosts = new Set();
  const filesExist = (slug) => PHOTO_SIZES.every((s) => existsSync(join(photosDir, `${slug}-${s}.webp`)));

  const failed = [];
  for (const a of curated.animals) {
    const shared = sharedFor(a.slug);
    if (shared) {
      snapshot.animals[a.slug] = { photo: shared };
      report.animals[a.slug] = { status: 'shared', file: shared.value.file_page, licence: shared.value.licence, author: shared.value.author, credit_short: shared.value.credit_short ?? null, reason: 'shared with Kerala: files are in the repo public/photos/, fact copied from data/sources/commons.json' };
      continue;
    }
    const candidates = titlesFor.get(a.slug) ?? [];
    const prevEntry = previous?.animals?.[a.slug];
    const prevRep = prevReport?.animals?.[a.slug];
    const keepPrevious = (why) => {
      if (prevEntry && filesExist(a.slug)) {
        snapshot.animals[a.slug] = prevEntry;
        report.animals[a.slug] = { ...(prevRep ?? {}), status: 'kept-previous', reason: why };
        return true;
      }
      return false;
    };
    if (candidates.length === 0) {
      report.animals[a.slug] = { status: 'none', reason: wd.animals?.[a.slug]?.status === 'resolved' ? 'no image on Wikidata and no free lead image on Wikipedia' : 'animal not resolved on Wikidata' };
      continue;
    }
    const { chosen, rejected } = choosePhoto(candidates, infos);
    if (!chosen) {
      const prevFileRejected = prevRep?.file && rejected.some((r) => r.file === prevRep.file);
      if (!prevFileRejected && keepPrevious('no new candidate was acceptable')) {
        report.animals[a.slug].rejected = rejected;
        continue;
      }
      report.animals[a.slug] = { status: 'rejected', rejected };
      continue;
    }
    const info = chosen.info;
    const same = prevRep?.file === chosen.title && prevRep?.sha1 === info.sha1 && prevEntry && filesExist(a.slug);
    let sizes = prevRep?.sizes ?? null;
    if (!same) {
      try {
        const { bytes } = await download(client, info, deadHosts);
        sizes = await writeSizes(bytes, staging, a.slug);
        staged.push(a.slug);
        log(`  ${a.slug}: ${chosen.title} (${info.licence})`);
      } catch (e) {
        const why = `download failed: ${e instanceof HttpError || e instanceof NetworkError ? e.message : e?.message ?? e}`;
        if (!keepPrevious(why)) report.animals[a.slug] = { status: 'error', file: chosen.title, reason: why, rejected };
        failed.push({ a, chosen, rejected });
        continue;
      }
    }
    snapshot.animals[a.slug] = { photo: photoFact(chosen, retrieved) };
    report.animals[a.slug] = acceptedReport(chosen, sizes, rejected);
  }
  // One more pass for downloads that failed (usually rate limits), after the others had time to settle.
  for (const { a, chosen, rejected } of failed) {
    try {
      const { bytes } = await download(client, chosen.info, deadHosts);
      const sizes = await writeSizes(bytes, staging, a.slug);
      staged.push(a.slug);
      log(`  ${a.slug}: ${chosen.title} (${chosen.info.licence}), second try`);
      snapshot.animals[a.slug] = { photo: photoFact(chosen, retrieved) };
      report.animals[a.slug] = acceptedReport(chosen, sizes, rejected);
    } catch {
      // Keep the first failure in the report.
    }
  }
  return { snapshot, report, staged, staging, photosDir };
}

function acceptedReport(chosen, sizes, rejected) {
  const { info } = chosen;
  return {
    status: 'accepted',
    file: chosen.title,
    from: chosen.from,
    licence: info.licence,
    author: info.author,
    credit_short: shortCredit(info.author_short ?? info.author, info.licence),
    sha1: info.sha1,
    original: { width: info.width, height: info.height },
    sizes,
    ...(rejected.length ? { rejected } : {}),
  };
}

if (isMain(import.meta.url)) {
  ensureProxySupport();
  const { root, only } = parseArgs();
  const dir = sourcesDir(root);
  const client = createClient({ minIntervalMs: { 'commons.wikimedia.org': 2500, 'en.wikipedia.org': 2500, 'upload.wikimedia.org': 2500, 'thumb.wikimedia.org': 2500, default: 1000 }, log: console.log });
  let result;
  try {
    result = await run({ root, only, client });
  } catch (e) {
    if (e instanceof NetworkError) exitUnreachable(e, 'Photo step stopped');
    console.error(`Photo step failed: ${e.message}. Nothing in data/sources/ or public/photos/ was changed.`);
    process.exit(1);
  }
  const { report, staged, staging, photosDir } = result;
  let { snapshot } = result;
  const prev = readJson(join(dir, 'commons.json'));
  const prevReport = readJson(join(dir, 'commons-report.json'));
  let fullReport = report;
  if (only && prev) {
    snapshot = { ...snapshot, animals: { ...prev.animals, ...snapshot.animals } };
    for (const slug of only) if (!(slug in result.snapshot.animals)) delete snapshot.animals[slug];
    fullReport = { ...report, animals: { ...(prevReport?.animals ?? {}), ...report.animals } };
  }
  const cleanup = () => rmSync(staging, { recursive: true, force: true });
  const parsed = SourceSnapshot.safeParse(snapshot);
  if (!parsed.success) {
    cleanup();
    console.error('The new Commons snapshot does not match the schema; the old one was kept:');
    for (const i of parsed.error.issues) console.error(`  ${i.path.join('.')}: ${i.message}`);
    process.exit(1);
  }
  const stagedSet = new Set(staged);
  const photoExists = (slug, size) => (stagedSet.has(slug) ? existsSync(join(staging, `${slug}-${size}.webp`)) : existsSync(join(photosDir, `${slug}-${size}.webp`)) || existsSync(join(sharedPhotosDir, `${slug}-${size}.webp`)));
  const added = newBuildErrors(root, { snapshots: { 'commons.json': snapshot }, photoExists });
  if (added.length) {
    cleanup();
    console.error('The new Commons snapshot would break the data build; the old one and the old photos were kept:');
    for (const e of added) console.error(`  ${e}`);
    process.exit(1);
  }
  mkdirSync(photosDir, { recursive: true });
  for (const slug of staged) for (const s of PHOTO_SIZES) copyFileSync(join(staging, `${slug}-${s}.webp`), join(photosDir, `${slug}-${s}.webp`));
  cleanup();
  writeJsonAtomic(join(dir, 'commons.json'), snapshot);
  writeJsonAtomic(join(dir, 'commons-report.json'), fullReport);

  const v = Object.values(report.animals);
  const n = (s) => v.filter((x) => x.status === s).length;
  console.log(`Photos: ${n('accepted')} accepted (${staged.length} downloaded), ${n('shared')} shared with Kerala, ${n('kept-previous')} kept from before, ${n('rejected')} rejected, ${n('none')} without a candidate, ${n('error')} failed. ${client.requests} requests.`);
  for (const [slug, r] of Object.entries(report.animals)) {
    if (r.status !== 'accepted') console.log(`  ${slug}: ${r.status}${r.reason ? `: ${r.reason}` : ''}`);
    for (const x of r.rejected ?? []) console.log(`    rejected ${x.file}: ${x.reason}`);
  }
  console.log('Wrote data/sources/commons.json and commons-report.json.');
}
