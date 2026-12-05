// GOA COPY (task G4) of scripts/fetch/links.mjs: imports point at the repo's scripts/ and DEFAULT_ROOT is states/goa.
// Fetch step 4 of 4 (build plan T06): check every outgoing link once.
// Links come from the snapshots (data/sources/wikidata.json, commons.json) and from sourced or checked facts
// in the curated files. Each is asked for with HEAD (GET if HEAD is refused), following redirects.
//
// Results: ok (2xx or 3xx), dead (404 or 410, or the host name no longer resolves), blocked (401, 403, 429:
// the site refuses robots, so we cannot tell), unknown (other errors), unreachable (no answer, or the network
// here does not allow the host). Only "dead" removes anything.
//
// The build reads only the snapshots, so a dead link is removed from the snapshot it came from:
// an official website or Wikipedia link is dropped, a dead source link loses its URL, and a photo whose
// Commons file page is gone is dropped. Dead links in curated files are listed for a person.
// Writes data/sources/links-report.json.
// Usage: node scripts/fetch/links.mjs [--root <dir>]
import { join } from 'node:path';
import { SourceSnapshot } from '../../../../scripts/data/schema.mjs';
import { exitUnreachable, isMain, newBuildErrors, parseArgs, readJson, sourcesDir, today, writeJsonAtomic } from './lib/common.mjs';
import { loadInputs } from '../../../../scripts/data/build-data.mjs';
import { NetworkError, createClient, ensureProxySupport } from '../../../../scripts/fetch/lib/http.mjs';

const LINK_KEYS = new Set(['url', 'file_page', 'licence_url']);
const PROBE_URL = 'https://www.wikidata.org/w/api.php?action=query&meta=siteinfo&format=json';
/** If more than this share of links is dead, something is wrong here, not with the links: remove nothing. */
export const MAX_DEAD_SHARE = 0.25;

/**
 * Every https link in an object, with its path. Picks values under url, file_page and licence_url,
 * and fact values that are links.
 * @returns {{ url: string, path: (string|number)[] }[]}
 */
export function collectLinks(obj, path = []) {
  const out = [];
  if (Array.isArray(obj)) obj.forEach((v, i) => out.push(...collectLinks(v, [...path, i])));
  else if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === 'string' && /^https:\/\//.test(v) && (LINK_KEYS.has(k) || k === 'value')) out.push({ url: v, path: [...path, k] });
      else out.push(...collectLinks(v, [...path, k]));
    }
  }
  return out;
}

/** HTTP status -> result. */
export function classifyStatus(status) {
  if (status >= 200 && status < 400) return 'ok';
  if (status === 404 || status === 410) return 'dead';
  if (status === 401 || status === 403 || status === 429) return 'blocked';
  return 'unknown';
}

/** A network error -> result. A host name that does not resolve is dead; anything else is unreachable. */
export function classifyNetworkError(error) {
  return /did not resolve \(ENOTFOUND\)/.test(error?.detail ?? '') ? 'dead' : 'unreachable';
}

export async function checkLink(client, url) {
  try {
    let res = await client.raw(url, { method: 'HEAD' });
    if (res.status >= 400 && res.status !== 404 && res.status !== 410) {
      // Some servers refuse HEAD; ask again with GET and drop the body.
      res = await client.raw(url, { method: 'GET' });
      await res.body?.cancel().catch(() => {});
    }
    const finalUrl = res.url && res.url !== url ? res.url : undefined;
    return { result: classifyStatus(res.status), status: res.status, ...(finalUrl ? { final_url: finalUrl } : {}) };
  } catch (e) {
    if (e instanceof NetworkError) return { result: classifyNetworkError(e), status: null, detail: e.detail };
    return { result: 'unknown', status: null, detail: e?.message ?? String(e) };
  }
}

/**
 * Removes one dead link from a snapshot (mutates it). Returns what was done, or null if nothing applies.
 * @param {any} snapshot @param {(string|number)[]} path
 */
export function pruneDead(snapshot, path) {
  const parentOf = (p) => p.slice(0, -1).reduce((o, k) => (o == null ? o : o[k]), snapshot);
  const at = (p) => p.reduce((o, k) => (o == null ? o : o[k]), snapshot);
  const key = path[path.length - 1];
  const field = path[2]; // [kind, slug, field, ...]
  if (path.length < 4) return null;
  // A link that is the fact's value: drop the fact.
  if (path.length === 4 && key === 'value' && ['wikipedia', 'official_url'].includes(String(field))) {
    delete parentOf(path.slice(0, 3))[field];
    return `removed ${field}`;
  }
  // A photo whose Commons file page is gone: drop the photo.
  if (field === 'photo' && (key === 'file_page' || (path[3] === 'source' && key === 'url'))) {
    delete parentOf(path.slice(0, 3)).photo;
    return 'removed photo';
  }
  // A dead source link: keep the fact, drop the link.
  if (key === 'url' && path[path.length - 2] === 'source') {
    delete at(path.slice(0, -1)).url;
    return `removed ${field} source link`;
  }
  return null;
}

export async function run({ root, client, log = console.log }) {
  const dir = sourcesDir(root);
  const snapshots = {};
  for (const f of ['wikidata.json', 'commons.json']) {
    const s = readJson(join(dir, f));
    if (s) snapshots[f] = s;
  }
  const inputs = loadInputs(root);
  const found = new Map(); // url -> [{ file, path }]
  const add = (file, links) => {
    for (const { url, path } of links) {
      const list = found.get(url) ?? [];
      list.push({ file, path });
      found.set(url, list);
    }
  };
  for (const [f, s] of Object.entries(snapshots)) add(`data/sources/${f}`, collectLinks({ animals: s.animals, parks: s.parks, towns: s.towns }));
  for (const { file, data } of [...inputs.animals, ...inputs.parks]) add(file, collectLinks(data));
  if (inputs.towns) add('data/curated/towns.json', collectLinks(inputs.towns));

  // Without a working network every link would look dead. Prove the network works first.
  await client.json(PROBE_URL);
  log(`Links: checking ${found.size} links.`);
  const results = [];
  for (const [url, where] of [...found.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const r = await checkLink(client, url);
    results.push({ url, ...r, found_in: where.map((w) => `${w.file}: ${w.path.join('.')}`) });
    if (r.result !== 'ok') log(`  ${r.result}: ${url}${r.status ? ` (HTTP ${r.status})` : ''}${r.detail ? ` (${r.detail})` : ''}`);
  }

  const removed = [];
  const forPerson = [];
  const dead = results.filter((x) => x.result === 'dead');
  const tooMany = results.length >= 8 && dead.length / results.length > MAX_DEAD_SHARE;
  for (const r of tooMany ? [] : dead) {
    for (const w of found.get(r.url)) {
      if (w.file.startsWith('data/sources/')) {
        const name = w.file.slice('data/sources/'.length);
        const done = pruneDead(snapshots[name], w.path);
        if (done) removed.push({ file: w.file, path: w.path.join('.'), url: r.url, action: done });
        else forPerson.push({ file: w.file, path: w.path.join('.'), url: r.url });
      } else forPerson.push({ file: w.file, path: w.path.join('.'), url: r.url });
    }
  }
  const counts = {};
  for (const r of results) counts[r.result] = (counts[r.result] ?? 0) + 1;
  const report = {
    checked: today(),
    counts,
    removed,
    dead_in_curated_files: forPerson,
    ...(tooMany ? { not_removed_because: [`${dead.length} of ${results.length} links look dead, more than ${MAX_DEAD_SHARE * 100}%; nothing was removed`] } : {}),
    links: results,
  };
  return { report, snapshots, removed };
}

if (isMain(import.meta.url)) {
  ensureProxySupport();
  const { root } = parseArgs();
  const dir = sourcesDir(root);
  const client = createClient({ minIntervalMs: { default: 1000 }, timeoutMs: 20_000, log: () => {} });
  let result;
  try {
    result = await run({ root, client });
  } catch (e) {
    if (e instanceof NetworkError) exitUnreachable(e, 'Link step stopped');
    console.error(`Link step failed: ${e.message}. Nothing in data/sources/ was changed.`);
    process.exit(1);
  }
  const { report, snapshots, removed } = result;
  if (removed.length) {
    for (const [name, s] of Object.entries(snapshots)) {
      const parsed = SourceSnapshot.safeParse(s);
      if (!parsed.success) {
        console.error(`Removing dead links would leave ${name} invalid; nothing was changed.`);
        process.exit(1);
      }
    }
    const added = newBuildErrors(root, { snapshots });
    if (added.length) {
      console.error('Removing the dead links would break the data build; the snapshots were kept and the report lists them:');
      for (const e of added) console.error(`  ${e}`);
      report.removed = [];
      report.not_removed_because = added;
    } else {
      for (const [name, s] of Object.entries(snapshots)) writeJsonAtomic(join(dir, name), s);
    }
  }
  writeJsonAtomic(join(dir, 'links-report.json'), report);
  console.log(`Links: ${Object.entries(report.counts).map(([k, v]) => `${v} ${k}`).join(', ') || 'none'}. Removed ${report.removed.length} dead link(s) from the snapshots. ${client.requests} requests.`);
  for (const r of report.removed) console.log(`  ${r.action}: ${r.url} (${r.file}: ${r.path})`);
  for (const r of report.dead_in_curated_files) console.log(`  dead link in a curated file, for a person: ${r.url} (${r.file}: ${r.path})`);
  console.log('Wrote data/sources/links-report.json.');
}
