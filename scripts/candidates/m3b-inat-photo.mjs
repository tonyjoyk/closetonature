// M3b helper: an iNaturalist photo (CC0, CC BY or CC BY-SA) for an animal with no usable Commons photo.
// Usage: node scripts/candidates/m3b-inat-photo.mjs <slug> <observation-id> <photo-id> <out.json>
import { writeFileSync, existsSync, readFileSync } from 'node:fs';
import { writeSizes, shortCredit, stripEmails } from '../fetch/photos.mjs';
import { createClient, ensureProxySupport } from '../fetch/lib/http.mjs';

ensureProxySupport();
const [slug, obsId, photoId, out] = process.argv.slice(2);
const client = createClient({ minIntervalMs: { default: 2000 }, log: console.log });
const obs = (await client.json(`https://api.inaturalist.org/v1/observations/${obsId}`)).results[0];
const photo = obs.photos.find((p) => String(p.id) === photoId);
const ok = { cc0: ['CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/'], 'cc-by': ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'], 'cc-by-sa': ['CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'] }[photo?.license_code];
if (!photo || !ok) throw new Error(`photo ${photoId} is not on observation ${obsId} or its licence (${photo?.license_code}) is not allowed`);
const author = stripEmails((photo.attribution.match(/^\(c\) (.*?), some rights reserved/) ?? [])[1] ?? obs.user.name ?? obs.user.login);
const { bytes } = await client.buffer(`https://inaturalist-open-data.s3.amazonaws.com/photos/${photoId}/large.${(photo.url.match(/\.(\w+)$/) ?? [])[1] ?? 'jpg'}`);
await writeSizes(bytes, 'public/photos', slug);
const date = new Date().toISOString().slice(0, 10);
const page = `https://www.inaturalist.org/observations/${obsId}`;
const all = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : {};
all[slug] = { value: { file_page: page, author, credit_short: shortCredit(author, ok[0]), licence: ok[0], licence_url: ok[1] }, status: 'sourced', basis: `No usable photo on Wikimedia Commons; iNaturalist observation ${obsId}, photo ${photoId}. Author and licence read from the iNaturalist API on ${date}; iNaturalist licences are version 4.0.`, source: { name: 'iNaturalist', url: page, licence: ok[0], retrieved: date } };
writeFileSync(out, JSON.stringify(all, null, 1));
console.log('ok', slug, author, ok[0]);
