// Runs every scripted gate and prints pass or fail.
//   node tests/run.mjs                 every species in data/
//   node tests/run.mjs peafowl gaur    only these (the silhouette gate still compares with all)
//   add --no-browser for the Node-only gates
import { loadData, nodeGates, speciesIds } from './gates.mjs';

const args = process.argv.slice(2);
const all = speciesIds();
const ids = args.filter((a) => !a.startsWith('--'));
const run = ids.length ? ids : all;
const results = Object.fromEntries(run.map((id) => [id, nodeGates.map((g) => g(loadData(id)))]));
if (!args.includes('--no-browser')) {
  const { browserGates } = await import('./browser-gates.mjs');
  const b = await browserGates(run, all);
  for (const id of run) results[id].push(...b[id]);
}
let failed = 0;
for (const id of run) {
  const data = loadData(id);
  const plan = data.gait.hop ? (data.glide ? 'bird: hop and glide' : 'hopper') : data.gait.headBob ? 'bird: walk' : 'walker';
  console.log(`\nQuality gates: ${data.name} (${id}.json, schema ${data.schema}, ${plan})\n`);
  for (const r of results[id]) {
    const tag = r.pass === null ? 'PEND' : r.pass ? 'PASS' : 'FAIL';
    if (r.pass === false) failed++;
    const v = Number.isNaN(r.value) ? '-' : `${+r.value.toFixed(3)} ${r.unit}`;
    console.log(`${tag}  ${r.name.padEnd(44)} ${v.padEnd(16)} (${r.atLeast ? 'at least' : r.limit === 0 ? 'must be' : 'under'} ${r.limit})`);
    console.log(`      ${r.note}`);
  }
}
console.log(failed ? `\n${failed} gate(s) failed` : `\nAll gates passed for ${run.join(', ')}`);
process.exit(failed ? 1 : 0);
