// Refresh summary (build plan T06, item 6): what the fetch steps found, in Markdown.
// Reads the reports in data/sources/ and writes to $GITHUB_STEP_SUMMARY when set, else to stdout.
// Usage: node scripts/fetch/summary.mjs [--state <slug>] [--root <dir>] [--out <file>]
import { appendFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isMain, parseArgs, readJson, sourcesDir } from './lib/common.mjs';

const esc = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');

/**
 * Pure: the reports in, Markdown out. Missing reports are skipped with a line saying so.
 * @param {{ wikidata: any, commons: any, gbif: any, links: any, ebird?: any, steps?: { name: string, ok: boolean, code: number }[] | null }} reports
 */
export function summarise({ wikidata, commons, gbif, links, ebird = null, steps = null }) {
  const out = ['## Refresh data', ''];
  if (steps) {
    out.push('| Step | Result |', '| --- | --- |');
    for (const s of steps) out.push(`| ${s.name} | ${s.ok ? 'done' : `failed (exit ${s.code})`} |`);
    out.push('');
  }

  out.push('### Wikidata');
  if (!wikidata) out.push('', 'No report.', '');
  else {
    const kinds = ['animals', 'parks', 'towns'];
    out.push('', `Read on ${wikidata.retrieved}.`, '');
    for (const k of kinds) {
      const v = Object.values(wikidata[k] ?? {});
      out.push(`- ${k[0].toUpperCase() + k.slice(1)} resolved: ${v.filter((x) => x.status === 'resolved').length} of ${v.length}`);
    }
    const unresolved = kinds.flatMap((k) => Object.entries(wikidata[k] ?? {}).filter(([, r]) => r.status !== 'resolved').map(([s, r]) => [k, s, r]));
    if (unresolved.length) {
      out.push('', '| Unresolved | Why | Suggestions |', '| --- | --- | --- |');
      for (const [k, s, r] of unresolved) out.push(`| ${k.slice(0, -1)} \`${s}\` | ${esc(r.reason)} | ${esc((r.suggestions ?? []).map((x) => `${x.id} ${x.label}`).join('; '))} |`);
    }
    const mism = Object.entries(wikidata.animals ?? {}).filter(([, r]) => r.risk_mismatch);
    out.push('', `Red List category mismatches against the drafts: ${mism.length}`);
    if (mism.length) {
      out.push('', '| Animal | Draft | Wikidata |', '| --- | --- | --- |');
      for (const [s, r] of mism) out.push(`| \`${s}\` | ${r.draft_risk} | ${r.risk} |`);
    }
    const names = kinds.flatMap((k) => Object.entries(wikidata[k] ?? {}).filter(([, r]) => r.status === 'resolved' && r.name_matches === false).map(([s, r]) => [s, r]));
    if (names.length) {
      out.push('', 'Names that differ from the Wikidata label (the curated name stays a draft):', '');
      for (const [s, r] of names) out.push(`- \`${s}\`: "${esc(r.curated_name ?? r.names?.[0])}", Wikidata "${esc(r.label)}"`);
    }
    const conflicts = wikidata.position_conflicts ?? [];
    if (conflicts.length) {
      out.push('', `Positions kept from the curated files because Wikidata disagrees by more than ${wikidata.position_conflict_km} km:`, '');
      for (const c of conflicts) out.push(`- \`${c.slug}\` (${c.wikidata_id}): ${c.km} km apart. Curated ${c.curated.lat}, ${c.curated.lon}; Wikidata ${c.wikidata.lat}, ${c.wikidata.lon}`);
    }
    out.push('');
  }

  out.push('### Photos');
  if (!commons) out.push('', 'No report.', '');
  else {
    const v = Object.entries(commons.animals ?? {});
    const n = (s) => v.filter(([, r]) => r.status === s).length;
    out.push('', `- Accepted: ${n('accepted')}`, `- Kept from the last refresh: ${n('kept-previous')}`, `- Rejected: ${n('rejected')}`, `- No candidate: ${n('none')}`, `- Failed: ${n('error')}`);
    const rej = v.flatMap(([s, r]) => (r.rejected ?? []).map((x) => [s, x, r.status]));
    if (rej.length) {
      out.push('', '| Animal | File | Reason | Photo used |', '| --- | --- | --- | --- |');
      for (const [s, x, st] of rej) out.push(`| \`${s}\` | ${esc(x.file)} | ${esc(x.reason)} | ${st === 'accepted' ? 'a later candidate' : st === 'kept-previous' ? 'the previous photo' : 'none'} |`);
    }
    for (const [s, r] of v.filter(([, r]) => ['none', 'error'].includes(r.status))) out.push(`- \`${s}\`: ${esc(r.reason)}`);
    out.push('');
  }

  out.push('### GBIF evidence');
  if (!gbif) out.push('', 'No report.', '');
  else {
    const taxa = Object.entries(gbif.taxa ?? {});
    const pairs = Object.values(gbif.counts ?? {}).flatMap((c) => Object.values(c)).filter((p) => p.curated !== false);
    out.push(
      '',
      `Records since ${gbif.since} within each park's radius, without captive records. Only records placed to better than the park radius and ${(gbif.max_precise_m ?? 5000) / 1000} km count as evidence.`,
      '',
      `- Species matched: ${taxa.filter(([, t]) => t.status === 'resolved').length} of ${taxa.length}`,
      `- Curated animal and park pairs counted: ${pairs.length}`,
      `- Seen often (20 or more): ${pairs.filter((p) => p.kept >= 20).length}`,
      `- Seen sometimes (3 to 19): ${pairs.filter((p) => p.kept >= 3 && p.kept < 20).length}`,
      `- Under 3: ${pairs.filter((p) => p.kept < 3).length}`,
      `- Records not used as evidence, in those pairs: ${pairs.reduce((n, p) => n + (p.obscured ?? 0), 0)} with hidden or coarse coordinates, ${pairs.reduce((n, p) => n + (p.unknown_precision ?? 0), 0)} with unknown precision`,
    );
    const extra = Object.entries(gbif.gbif_only ?? {});
    if (extra.length) {
      out.push('', 'Parks the author did not list, with 3 or more records (the build publishes these as GBIF links):', '');
      for (const [s, ps] of extra) out.push(`- \`${s}\`: ${ps.join(', ')}`);
    }
    for (const [s, t] of taxa.filter(([, t]) => t.status !== 'resolved')) out.push(`- Unmatched \`${s}\`: ${esc(t.reason)}`);
    for (const e of gbif.errors ?? []) out.push(`- ${esc(e)}`);
    out.push('');
  }

  // eBird (E1): shown only when its report exists, so a refresh without the step reads as before.
  if (ebird) {
    out.push('### eBird evidence', '');
    if (ebird.imported) out.push(`Imported on ${ebird.imported.on} from ${esc(ebird.imported.from)}; no request made.`, '');
    else out.push(`Read on ${ebird.retrieved}: ${ebird.requests ?? 0} requests.`, '');
    const parks = Object.entries(ebird.parks ?? {});
    const n = (a) => parks.filter(([, p]) => String(p.action).startsWith(a)).length;
    out.push(
      `- Birds matched to eBird: ${Object.keys(ebird.taxa ?? {}).length}; unmatched: ${(ebird.unmatched ?? []).length}`,
      `- Parks read: ${n('fetched')}; counts kept (same hotspots, less than 30 days old): ${n('reused')}; imported: ${n('imported')}; no hotspot: ${n('none')}`,
    );
    for (const u of ebird.unmatched ?? []) out.push(`- Unmatched \`${typeof u === 'string' ? u : u.slug}\``);
    const sug = Object.entries(ebird.suggestions ?? {});
    if (sug.length) {
      out.push('', 'Birds counted at parks their record does not list (for a person; never published):', '');
      for (const [s, ps] of sug) out.push(`- \`${s}\`: ${ps.map((p) => `${p.park} (${p.checklists} of ${p.sampled}, tier ${p.tier})`).join(', ')}`);
    }
    if (ebird.refused) out.push('', `Refused: ${esc(ebird.refused)}`);
    for (const e of ebird.errors ?? []) out.push(`- ${esc(e)}`);
    out.push('');
  }

  out.push('### Links');
  if (!links) out.push('', 'No report.', '');
  else {
    out.push('', `Checked on ${links.checked}: ${Object.entries(links.counts ?? {}).map(([k, v]) => `${v} ${k}`).join(', ') || 'none'}.`);
    const dead = (links.links ?? []).filter((l) => l.result === 'dead');
    if (dead.length) {
      out.push('', '| Dead link | Found in |', '| --- | --- |');
      for (const l of dead) out.push(`| ${esc(l.url)} | ${esc(l.found_in.join('; '))} |`);
    }
    for (const r of links.removed ?? []) out.push(`- ${r.action}: ${esc(r.url)}`);
    for (const r of links.dead_in_curated_files ?? []) out.push(`- For a person: ${esc(r.url)} in ${r.file}`);
    out.push('');
  }
  return out.join('\n');
}

export function loadReports(root) {
  const dir = sourcesDir(root);
  return {
    wikidata: readJson(join(dir, 'wikidata-report.json')),
    commons: readJson(join(dir, 'commons-report.json')),
    gbif: readJson(join(dir, 'gbif-report.json')),
    links: readJson(join(dir, 'links-report.json')),
    ebird: readJson(join(dir, 'ebird-report.json')),
  };
}

if (isMain(import.meta.url)) {
  const { root } = parseArgs();
  const i = process.argv.indexOf('--out');
  const md = summarise(loadReports(root));
  if (i > 0 && process.argv[i + 1]) writeFileSync(process.argv[i + 1], md + '\n');
  else if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
  else console.log(md);
}
