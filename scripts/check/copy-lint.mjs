// Copy lint (plan section 5, rule C-5). `npm run check:copy`.
// Checks every string in src/copy/ and every on-screen value in data/curated/ for:
// em dashes, exclamation marks, US spellings, banned words, italic two-word Latin names, and scientific names.
// Also checks that no file in src/ contains an em dash, and that no state's name is written out in src/
// outside comments (the names live in states/registry.json, G6b).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));

// Indian spelling: flag the US form (whole words, any case).
export const US_SPELLINGS = {
  color: 'colour', colors: 'colours', colored: 'coloured', colorful: 'colourful',
  favorite: 'favourite', favorites: 'favourites', favor: 'favour',
  center: 'centre', centers: 'centres', centered: 'centred',
  meter: 'metre', meters: 'metres', kilometer: 'kilometre', kilometers: 'kilometres',
  behavior: 'behaviour', behaviors: 'behaviours', neighbor: 'neighbour', neighbors: 'neighbours', neighboring: 'neighbouring',
  gray: 'grey', honor: 'honour', harbor: 'harbour', catalog: 'catalogue', traveler: 'traveller', travelers: 'travellers',
  traveling: 'travelling', organize: 'organise', organized: 'organised', recognize: 'recognise', realize: 'realise',
  analyze: 'analyse', license: 'licence (noun)', licenses: 'licences', theater: 'theatre', defense: 'defence',
  fiber: 'fibre', jewelry: 'jewellery', mold: 'mould', aluminum: 'aluminium', program: 'programme', programs: 'programmes',
};

// Words that add nothing or talk down to the reader.
export const BANNED = ['simply', 'just', 'easily', 'obviously', 'clearly', 'basically', 'utilize', 'utilise', 'leverage', 'amazing', 'awesome', 'click here', 'please note', 'seamless', 'cutting-edge'];

/**
 * Extracts string literals (with line numbers) from TypeScript or JavaScript source.
 * Template literal ${...} parts are replaced by a space. Comments are skipped.
 * @param {string} src
 * @returns {{ line: number, text: string }[]}
 */
export function stringLiterals(src) {
  const out = [];
  let i = 0;
  let line = 1;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === '\n') { line++; i++; continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') {
      i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') line++; i++; }
      i += 2;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      const startLine = line;
      let text = '';
      i++;
      while (i < n && src[i] !== c) {
        if (src[i] === '\\') { text += src[i + 1] ?? ''; i += 2; continue; }
        if (c === '`' && src[i] === '$' && src[i + 1] === '{') {
          let depth = 1;
          i += 2;
          while (i < n && depth) { if (src[i] === '{') depth++; else if (src[i] === '}') depth--; if (src[i] === '\n') line++; i++; }
          text += ' ';
          continue;
        }
        if (src[i] === '\n') line++;
        text += src[i];
        i++;
      }
      i++;
      out.push({ line: startLine, text });
      continue;
    }
    i++;
  }
  return out;
}

/**
 * @param {string} text
 * @param {string[]} scientificNames lower case
 * @returns {string[]} problems
 */
export function lintText(text, scientificNames = []) {
  const problems = [];
  if (text.includes('—')) problems.push('em dash');
  if (/\s–\s/.test(text)) problems.push('en dash used as a dash');
  if (text.includes('!')) problems.push('exclamation mark');
  for (const [us, ind] of Object.entries(US_SPELLINGS)) {
    if (new RegExp(`\\b${us}\\b`, 'i').test(text)) problems.push(`US spelling "${us}" (use ${ind})`);
  }
  for (const w of BANNED) if (new RegExp(`\\b${w}\\b`, 'i').test(text)) problems.push(`banned word "${w}"`);
  if (/(<(i|em)>\s*[A-Z][a-z]+ [a-z]+\s*<\/(i|em)>)|(\*[A-Z][a-z]+ [a-z]+\*)|(\b_[A-Z][a-z]+ [a-z]+_\b)/.test(text)) {
    problems.push('italic two-word Latin name');
  }
  const lower = text.toLowerCase();
  for (const s of scientificNames) if (lower.includes(s)) problems.push(`scientific name "${s}"`);
  return problems;
}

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

// On-screen values in curated files: skip internal fields.
const SKIP_KEYS = new Set(['basis', 'source', 'scientific_name', 'slug', 'status', 'checked_by', 'checked_on', 'wikidata_id', 'kind', 'park', 'group', 'method_version', 'direction', 'scope', 'file_page', 'licence', 'licence_url', 'author']);
function* dataStrings(value, path) {
  if (typeof value === 'string') { if (!/^https?:\/\//.test(value)) yield [path, value]; return; }
  if (Array.isArray(value)) { for (let i = 0; i < value.length; i++) yield* dataStrings(value[i], `${path}[${i}]`); return; }
  if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) if (!SKIP_KEYS.has(k)) yield* dataStrings(v, path ? `${path}.${k}` : k);
}

/**
 * Source with its comments blanked out (line breaks kept, so line numbers hold). Strings are kept.
 * Handles line comments, block comments, and in .astro files HTML comments.
 * @param {string} src
 */
export function withoutComments(src) {
  let out = '';
  let i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/' && src[i - 1] !== ':' && src[i - 1] !== '\\') {
      while (i < n && src[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') out += '\n'; i++; }
      i += 2;
      continue;
    }
    if (c === '<' && src.startsWith('<!--', i)) {
      i += 4;
      while (i < n && !src.startsWith('-->', i)) { if (src[i] === '\n') out += '\n'; i++; }
      i += 3;
      continue;
    }
    if (c === '"' || c === '`') {
      // Strings are kept whole, so a "//" inside one is not taken for a comment. Single quotes are left
      // alone: in JSX text they are apostrophes.
      const q = c;
      out += c;
      i++;
      while (i < n && src[i] !== q) {
        if (src[i] === '\\') { out += src[i] + (src[i + 1] ?? ''); i += 2; continue; }
        out += src[i];
        i++;
      }
      out += src[i] ?? '';
      i++;
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

/**
 * The state names from states/registry.json. A state's name is written out only in the registry, in tests
 * and in comments (G6b): everything on screen takes it from the page's state.
 * @param {string} root
 */
export function stateNames(root = ROOT) {
  const file = join(root, 'states', 'registry.json');
  if (!existsSync(file)) return [];
  return JSON.parse(readFileSync(file, 'utf8')).states.map((/** @type {{ name: string }} */ s) => s.name);
}

/**
 * Lines in src/ that write out a state's name outside a comment.
 * @param {string} root
 */
export function stateNameProblems(root = ROOT) {
  const names = stateNames(root);
  if (!names.length) return [];
  const re = new RegExp(`\\b(${names.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`);
  const problems = [];
  for (const f of walk(join(root, 'src'), ['.ts', '.tsx', '.astro', '.mjs', '.js'])) {
    withoutComments(readFileSync(f, 'utf8'))
      .split('\n')
      .forEach((l, i) => {
        const m = l.match(re);
        if (m) problems.push(`${relative(root, f)}:${i + 1}: state name "${m[1]}" written out; take it from the state (states/registry.json).`);
      });
  }
  return problems;
}

export function run(root = ROOT) {
  const problems = [...stateNameProblems(root)];
  const curatedFiles = walk(join(root, 'data', 'curated'), ['.json']);
  const scientificNames = [];
  for (const f of curatedFiles) {
    const d = JSON.parse(readFileSync(f, 'utf8'));
    if (typeof d.scientific_name === 'string') scientificNames.push(d.scientific_name.toLowerCase());
  }

  for (const f of walk(join(root, 'src', 'copy'), ['.ts'])) {
    for (const { line, text } of stringLiterals(readFileSync(f, 'utf8'))) {
      for (const p of lintText(text, scientificNames)) problems.push(`${relative(root, f)}:${line}: ${p}: "${text.trim().slice(0, 80)}"`);
    }
  }

  for (const f of curatedFiles) {
    const d = JSON.parse(readFileSync(f, 'utf8'));
    for (const [path, text] of dataStrings(d, '')) {
      for (const p of lintText(text, scientificNames)) problems.push(`${relative(root, f)}: ${path}: ${p}: "${text.slice(0, 80)}"`);
    }
  }

  for (const f of walk(join(root, 'src'), ['.ts', '.tsx', '.astro', '.css', '.mjs', '.js'])) {
    readFileSync(f, 'utf8').split('\n').forEach((l, i) => {
      if (l.includes('—')) problems.push(`${relative(root, f)}:${i + 1}: em dash`);
    });
  }
  return problems;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const problems = run();
  for (const p of problems) console.error(p);
  if (problems.length) {
    console.error(`\nCopy lint failed with ${problems.length} problem(s).`);
    process.exit(1);
  }
  console.log('Copy lint ok.');
}
