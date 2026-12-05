// Polite fetch for Wikimedia hosts: one request at a time, spaced, backs off on 429/5xx.
const UA = 'CloseToNatureDataBot/0.1 (+https://github.com/tonyjoyk/closetonature)';
let last = 0;
export async function politeGet(url, { gap = 2500, tries = 6 } = {}) {
  for (let i = 0; i < tries; i++) {
    const wait = Math.max(0, last + gap - Date.now());
    if (wait) await new Promise((r) => setTimeout(r, wait));
    last = Date.now();
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
    if (res.ok) return res.text();
    if (res.status === 429 || res.status >= 500) {
      const ra = Number(res.headers.get('retry-after')) || 0;
      await new Promise((r) => setTimeout(r, Math.max(ra * 1000, 5000 * 2 ** i)));
      continue;
    }
    throw new Error(`${res.status} for ${url}`);
  }
  throw new Error(`gave up on ${url}`);
}
