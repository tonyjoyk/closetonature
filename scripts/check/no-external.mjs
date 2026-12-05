// Base path and external request check (plan 2.3, rule C-4). `npm run check:external`.
// 1. No string in src/ may start with "/" and name a site path, except in src/lib/url.ts.
// 2. No http(s) address in src/ outside src/copy/ (links the visitor clicks live in copy or data).
// 3. If dist/ exists: no HTML or CSS in it loads anything from another host, and every root path
//    in it starts with the base.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const BASE = process.env.SITE_BASE ?? '/closetonature/';

const URL_HELPER = join('src', 'lib', 'url.ts');
const ALLOWED_HOSTS_IN_SRC = ['www.w3.org']; // XML namespaces, never fetched

function walk(dir, exts) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p, exts));
    else if (exts.some((e) => name.endsWith(e))) out.push(p);
  }
  return out.sort();
}

/** A quote, then "/", then a path character: "/in/kerala/", '/sources', `/closetonature/`. */
const ABSOLUTE_PATH = /(["'`])\/(?![/*])[A-Za-z0-9_.~-][^"'`\s]*\1/g;
const EXTERNAL = /\bhttps?:\/\/([a-z0-9.-]+)/gi;

export function checkSource(root = ROOT) {
  const problems = [];
  for (const f of walk(join(root, 'src'), ['.ts', '.tsx', '.astro', '.mjs', '.js', '.css'])) {
    const rel = relative(root, f);
    const lines = readFileSync(f, 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (rel !== URL_HELPER) {
        for (const m of line.matchAll(ABSOLUTE_PATH)) problems.push(`${rel}:${i + 1}: absolute site path ${m[0]}; build it with url() from src/lib/url.ts.`);
      }
      if (!rel.startsWith(join('src', 'copy') + sep)) {
        for (const m of line.matchAll(EXTERNAL)) {
          if (!ALLOWED_HOSTS_IN_SRC.includes(m[1].toLowerCase())) problems.push(`${rel}:${i + 1}: address on another host (${m[0]}); only copy and data may hold links.`);
        }
      }
    });
  }
  return problems;
}

/** Tags whose src or href makes the browser fetch something. */
const FETCHING = [
  /<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi,
  /<link\b(?![^>]*\brel\s*=\s*["'](?:canonical|alternate)["'])[^>]*\bhref\s*=\s*["']([^"']+)["']/gi,
  /<(?:img|source|iframe|video|audio|embed|track)\b[^>]*\bsrcs?e?t?\s*=\s*["']([^"']+)["']/gi,
  /<astro-island\b[^>]*\b(?:component-url|renderer-url|before-hydration-url)\s*=\s*["']([^"']+)["']/gi,
];
const ANY_HREF = /\b(?:href|src|action)\s*=\s*["']([^"']+)["']/gi;
const CSS_URL = /url\(\s*["']?([^"')]+)["']?\s*\)|@import\s+["']([^"']+)["']/gi;

const isExternal = (u) => /^(https?:)?\/\//i.test(u);
const isRootOutsideBase = (u) => u.startsWith('/') && !u.startsWith('//') && !u.startsWith(BASE);

export function checkDist(root = ROOT) {
  const dist = join(root, 'dist');
  if (!existsSync(dist)) return { problems: [], checked: false };
  const problems = [];
  for (const f of walk(dist, ['.html'])) {
    const rel = relative(root, f);
    const html = readFileSync(f, 'utf8');
    for (const re of FETCHING) {
      for (const m of html.matchAll(re)) {
        for (const u of m[1].split(',').map((s) => s.trim().split(/\s+/)[0])) {
          if (isExternal(u)) problems.push(`${rel}: loads ${u} from another host.`);
        }
      }
    }
    for (const m of html.matchAll(ANY_HREF)) {
      if (isRootOutsideBase(m[1])) problems.push(`${rel}: path ${m[1]} is outside the base ${BASE}.`);
    }
  }
  for (const f of walk(dist, ['.css'])) {
    const rel = relative(root, f);
    for (const m of readFileSync(f, 'utf8').matchAll(CSS_URL)) {
      const u = m[1] ?? m[2];
      if (u.startsWith('data:')) continue;
      if (isExternal(u)) problems.push(`${rel}: loads ${u} from another host.`);
      else if (isRootOutsideBase(u)) problems.push(`${rel}: path ${u} is outside the base ${BASE}.`);
    }
  }
  return { problems, checked: true };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const problems = checkSource();
  const dist = checkDist();
  problems.push(...dist.problems);
  for (const p of problems) console.error(p);
  if (problems.length) {
    console.error(`\nBase path and external request check failed with ${problems.length} problem(s).`);
    process.exit(1);
  }
  console.log(`Base path and external request check ok (src/${dist.checked ? ' and dist/' : '; dist/ not built, skipped'}).`);
}
