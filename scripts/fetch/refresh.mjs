// Runs the fetch steps in order, then writes the refresh summary (build plan T06; used by
// .github/workflows/data-refresh.yml). A failed step does not stop the next one: each step keeps its own
// last good snapshot, so whatever succeeded can still be reviewed. Exits 1 if any step failed.
// Steps: --steps a,b (from the workflow input), else "steps" in data/refresh-request.json, else the four
// default steps. The eBird step (E1) runs only when named: it needs an eBird API key, which the sandbox's
// proxy adds and the GitHub workflow does not have yet.
// One state per run: --state <slug> (default Kerala); each step gets the same state and root.
// Usage: node scripts/fetch/refresh.mjs [--state <slug>] [--root <dir>] [--steps wikidata,photos,gbif,ebird,links] [--summary-out <file>]
import { spawnSync } from 'node:child_process';
import { appendFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMain, parseArgs, readJson } from './lib/common.mjs';
import { ensureProxySupport } from './lib/http.mjs';
import { loadReports, summarise } from './summary.mjs';

/** The default steps ("all"). */
export const STEPS = ['wikidata', 'photos', 'gbif', 'links'];
/** Every step, in the order they run. eBird is only run when named. */
export const ALL_STEPS = ['wikidata', 'photos', 'gbif', 'ebird', 'links'];

/** Picks the steps to run, in the fixed order. Unknown names are an error, not ignored. */
export function chooseSteps(fromArgs, fromRequest) {
  const raw = (fromArgs && fromArgs.trim()) || (Array.isArray(fromRequest) ? fromRequest.join(',') : '') || STEPS.join(',');
  const wanted = raw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  const unknown = wanted.filter((s) => s !== 'all' && !ALL_STEPS.includes(s));
  if (unknown.length) throw new Error(`unknown step(s): ${unknown.join(', ')}. Use ${ALL_STEPS.join(', ')} or all`);
  return ALL_STEPS.filter((s) => (wanted.includes('all') && STEPS.includes(s)) || wanted.includes(s));
}

if (isMain(import.meta.url)) {
  ensureProxySupport();
  const { root, state, steps: stepsArg } = parseArgs();
  const request = readJson(join(root, 'data', 'refresh-request.json'));
  let steps;
  try {
    steps = chooseSteps(stepsArg, request?.steps);
  } catch (e) {
    console.error(`Refresh: ${e.message}.`);
    process.exit(1);
  }
  const here = fileURLToPath(new URL('.', import.meta.url));
  const results = [];
  for (const name of steps) {
    console.log(`\n=== ${name} ===`);
    const r = spawnSync(process.execPath, [join(here, `${name}.mjs`), '--state', state.slug, '--root', root], { stdio: 'inherit', env: process.env });
    results.push({ name, ok: r.status === 0, code: r.status ?? 1 });
  }
  const md = summarise({ ...loadReports(root), steps: results });
  const i = process.argv.indexOf('--summary-out');
  if (i > 0 && process.argv[i + 1]) writeFileSync(process.argv[i + 1], md + '\n');
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
  else console.log(`\n${md}`);
  process.exit(results.every((r) => r.ok) ? 0 : 1);
}
