// Runs every scripted gate for one species and prints pass or fail.
//   node tests/run.mjs [species] [--no-browser]
import { loadData, nodeGates } from './gates.mjs';

const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith('--')) || 'elephant';
const data = loadData(id);
const results = nodeGates.map((g) => g(data));
if (!args.includes('--no-browser')) {
  const { browserGates } = await import('./browser-gates.mjs');
  results.push(...await browserGates(id));
}
console.log(`\nQuality gates: ${data.name} (${id}.json, schema ${data.schema})\n`);
let failed = 0;
for (const r of results) {
  const tag = r.pass === null ? 'PEND' : r.pass ? 'PASS' : 'FAIL';
  if (r.pass === false) failed++;
  const v = Number.isNaN(r.value) ? '-' : `${+r.value.toFixed(3)} ${r.unit}`;
  console.log(`${tag}  ${r.name.padEnd(44)} ${v.padEnd(16)} (${r.atLeast ? 'at least' : r.limit === 0 ? 'must be' : 'under'} ${r.limit})`);
  console.log(`      ${r.note}`);
}
console.log(failed ? `\n${failed} gate(s) failed` : '\nAll gates passed (PEND = waiting for other species)');
process.exit(failed ? 1 : 0);
