import { politeGet } from './polite-fetch.mjs';
import { writeFileSync, existsSync, readFileSync } from 'node:fs';
const out = new URL('../data/sources/g1/', import.meta.url).pathname;
const names = ['Muntiacus muntjak','Tetracerus quadricornis','Manis crassicaudata','Loris lydekkerianus','Semnopithecus hypoleucos','Sousa plumbea','Hypnale hypnale','Lepidochelys olivacea'];
const q = `SELECT ?i ?n WHERE { VALUES ?n { ${names.map((n) => `"${n}"`).join(' ')} } ?i wdt:P225 ?n . }`;
const txt = await politeGet('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q));
writeFileSync(out + 'new-animals-sparql.json', txt);
const rows = JSON.parse(txt).results.bindings.map((b) => [b.n.value, b.i.value.split('/').pop()]);
console.log(rows);
