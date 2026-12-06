// The state registry (states/registry.json, G6 design section 1): which states the site has, where each
// state's data lives, and the facts the scripts need about a state. Bounds and zoom range come from the
// state's own tiles/meta.json, the park list from its park folder; nothing about a state is hard-coded.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

export const REPO_ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));

const StateSlug = z.string().regex(/^[a-z]+(-[a-z]+)*$/);
export const RegistryFile = z
  .strictObject({
    default: StateSlug,
    states: z
      .array(
        z.strictObject({
          slug: StateSlug,
          id: z.string().regex(/^[A-Z]{2}-[A-Z]{2,3}$/, 'ISO 3166-2 code, such as IN-KL.'),
          name: z.string().trim().min(1),
          root: z.string().min(1), // where data/curated, data/evidence, data/sources and data/audit live
          tiles: z.string().min(1), // public/<tiles>/ (G6b); <root>/public/tiles/ is still read for a state not moved yet
          outline: z.string().min(1), // public/<outline>; until then <root>/public/geo/<file name>
          // The app's own facts about a state (G6b), read at build time by src/lib/published.ts:
          view: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional(), // [west, south, east, north] of the state itself: the first view
          labels: z
            .array(z.strictObject({ id: z.string().min(1), kind: z.enum(['region', 'sea']), lon: z.number(), lat: z.number() }))
            .optional(), // neighbour and sea names on the map; the words are in src/copy/map.ts
          roam: z.boolean().optional(), // roaming animals on this state's map (they need the state's land masks, G7)
          // G7: which park links a roaming animal may stand at, by status; absent means every link (Kerala, as before G7)
          roamLinks: z.array(z.enum(['confirmed', 'likely', 'unconfirmed'])).min(1).optional(),
        }),
      )
      .min(1),
  })
  .superRefine((r, ctx) => {
    const slugs = r.states.map((s) => s.slug);
    if (new Set(slugs).size !== slugs.length) ctx.addIssue({ code: 'custom', path: ['states'], message: 'State slugs must be unique.' });
    if (!slugs.includes(r.default)) ctx.addIssue({ code: 'custom', path: ['default'], message: `default "${r.default}" is not a state.` });
  });

/** The park slugs of a state: the files in <root>/data/curated/parks/, sorted. */
export function parkSlugsIn(root) {
  const dir = join(root, 'data', 'curated', 'parks');
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => basename(f, '.json')).sort() : [];
}

const firstExisting = (files) => files.find((f) => existsSync(f)) ?? null;

/**
 * One registry entry with everything resolved: absolute root, tile meta, bounds, zoom range, park list,
 * outline file and the loose box used by the schema (the tile bounds; the outline check is the strict one).
 * @param {z.infer<typeof RegistryFile>['states'][number]} entry
 * @param {string} repoRoot
 * @param {{ root?: string }} [opts] root: read the data and parks from another folder (fixtures, --root)
 */
export function resolveState(entry, repoRoot, opts = {}) {
  const root = opts.root ? resolve(opts.root) : resolve(repoRoot, entry.root);
  const stateRoot = resolve(repoRoot, entry.root);
  const metaFile = firstExisting([join(repoRoot, 'public', entry.tiles, 'meta.json'), join(stateRoot, 'public', 'tiles', 'meta.json')]);
  if (!metaFile) throw new Error(`State ${entry.slug}: no tiles/meta.json (looked in public/${entry.tiles}/ and ${entry.root}/public/tiles/).`);
  const meta = JSON.parse(readFileSync(metaFile, 'utf8'));
  const [west, south, east, north] = meta.bounds;
  const outlineFile = firstExisting([
    join(repoRoot, 'public', entry.outline),
    join(stateRoot, 'public', entry.outline),
    join(stateRoot, 'public', 'geo', basename(entry.outline)),
  ]);
  return {
    slug: entry.slug,
    id: entry.id,
    name: entry.name,
    root,
    rootRel: entry.root,
    tiles: entry.tiles,
    outline: entry.outline,
    outlineFile,
    tilesMeta: metaFile,
    bounds: [west, south, east, north],
    minzoom: meta.minzoom,
    maxzoom: meta.maxzoom,
    bbox: Object.freeze({ west, south, east, north }),
    parks: parkSlugsIn(root),
  };
}

/**
 * The registry, validated, with every state resolved. States keep the registry's order: the first state
 * that has an animal owns its worldwide facts (G6 design section 2).
 * @param {string} [repoRoot]
 */
export function loadRegistry(repoRoot = REPO_ROOT) {
  const file = join(repoRoot, 'states', 'registry.json');
  const r = RegistryFile.safeParse(JSON.parse(readFileSync(file, 'utf8')));
  if (!r.success) throw new Error(`states/registry.json: ${r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
  return { repoRoot, default: r.data.default, entries: r.data.states, states: r.data.states.map((e) => resolveState(e, repoRoot)) };
}

/** @typedef {ReturnType<typeof resolveState>} State */

/**
 * One state by slug (default: the registry's default state).
 * @param {string | null} [slug]
 * @param {{ repoRoot?: string, root?: string }} [opts]
 * @returns {State}
 */
export function getState(slug = null, opts = {}) {
  const repoRoot = opts.repoRoot ?? REPO_ROOT;
  const reg = loadRegistry(repoRoot);
  const want = slug ?? reg.default;
  const entry = reg.entries.find((e) => e.slug === want);
  if (!entry) throw new Error(`Unknown state "${want}". States in states/registry.json: ${reg.entries.map((e) => e.slug).join(', ')}.`);
  return opts.root ? resolveState(entry, repoRoot, { root: opts.root }) : /** @type {State} */ (reg.states.find((s) => s.slug === want));
}

/** --state <slug> from the command line, or null. */
export function stateArg(argv = process.argv.slice(2)) {
  const i = argv.indexOf('--state');
  if (i < 0) return null;
  const v = argv[i + 1];
  if (!v || v.startsWith('--')) throw new Error('--state needs a state slug, such as --state goa.');
  return v;
}

/**
 * True when lon, lat lies inside the state's loose box (its tile bounds).
 * @param {{ bbox: { west: number, south: number, east: number, north: number } }} state
 * @param {number} lon
 * @param {number} lat
 */
export const inBox = (state, lon, lat) => lon >= state.bbox.west && lon <= state.bbox.east && lat >= state.bbox.south && lat <= state.bbox.north;
