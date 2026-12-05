import { politeGet } from './polite-fetch.mjs';
import { writeFileSync } from 'node:fs';
const out = new URL('../data/sources/g1/', import.meta.url).pathname;
for (const t of ['Mhadei_Wildlife_Sanctuary','Bhagwan_Mahaveer_Sanctuary_and_Mollem_National_Park','Netravali_Wildlife_Sanctuary','Cotigao_Wildlife_Sanctuary','Bondla_Wildlife_Sanctuary','Salim_Ali_Bird_Sanctuary']) {
  const txt = await politeGet(`https://en.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&format=json&formatversion=2&titles=${t}`, { gap: 4000 });
  writeFileSync(out + `wp-${t}.json`, txt); console.log(t, txt.length);
}
