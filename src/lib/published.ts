// Build-time access to data/published/<state>/ (written by scripts/data/build-data.mjs) and to the state
// registry (states/registry.json). Import only from .astro pages and endpoints; never from the island.
import registryFile from '../../states/registry.json';
import type { Bbox } from './geo';
import type { Region } from './region';
import type { DataVersion, PublishedAnimal, PublishedStates, StateIndex } from './types';

const indexFiles = import.meta.glob<StateIndex>('../../data/published/*/index.json', { eager: true, import: 'default' });
const versionFiles = import.meta.glob<DataVersion>('../../data/published/*/version.json', { eager: true, import: 'default' });
const animalFiles = import.meta.glob<PublishedAnimal>('../../data/published/*/animals/*.json', { eager: true, import: 'default' });
const statesFiles = import.meta.glob<PublishedStates>('../../data/published/states.json', { eager: true, import: 'default' });

/** The state slug in a path such as "../../data/published/goa/index.json". */
const stateOf = (path: string) => path.split('published/')[1].split('/')[0];

function forState<T>(files: Record<string, T>, state: string, what: string): T {
  const hit = Object.entries(files).find(([p]) => stateOf(p) === state);
  if (!hit) throw new Error(`data/published/${state}/${what} is missing. Run npm run data:build first.`);
  return hit[1];
}

/** The states with published data, in registry order. */
export const loadStates = (): PublishedStates => {
  const v = Object.values(statesFiles)[0];
  if (!v) throw new Error('data/published/states.json is missing. Run npm run data:build first.');
  return v;
};
export const defaultState = (): string => loadStates().default;
export const stateSlugs = (): string[] => loadStates().states.map((s) => s.slug);

export const loadIndex = (state: string = defaultState()): StateIndex => forState(indexFiles, state, 'index.json');
export const loadVersion = (state: string = defaultState()): DataVersion => forState(versionFiles, state, 'version.json');
export const loadAnimals = (state: string = defaultState()): PublishedAnimal[] =>
  Object.entries(animalFiles)
    .filter(([p]) => stateOf(p) === state)
    .map(([, a]) => a)
    .sort((a, b) => a.slug.localeCompare(b.slug));
export function loadAnimal(slug: string, state: string = defaultState()): PublishedAnimal {
  const a = loadAnimals(state).find((x) => x.slug === slug);
  if (!a) throw new Error(`No published animal "${slug}" in ${state}.`);
  return a;
}

type RegistryEntry = (typeof registryFile.states)[number];
const entryFor = (slug: string): RegistryEntry => {
  const e = registryFile.states.find((s) => s.slug === slug);
  if (!e) throw new Error(`State "${slug}" is not in states/registry.json.`);
  return e;
};

/** The registry entry of a state: its name, outline file and tile folder. */
export const registryEntry = (slug: string) => entryFor(slug);

/**
 * Everything the island needs to know about the state it shows, passed to it as a prop (G6b item 3).
 * Bounds and zoom range come from the state's tiles (through states.json); view, labels and roam from the registry.
 */
export function loadRegion(slug: string): Region {
  const all = loadStates();
  const s = all.states.find((x) => x.slug === slug);
  if (!s) throw new Error(`State "${slug}" has no published data.`);
  const e = entryFor(slug);
  return {
    slug,
    name: s.name,
    default: all.default,
    tiles: e.tiles,
    outline: e.outline,
    view: (e.view ?? s.bounds) as Bbox,
    bounds: s.bounds as Bbox,
    minzoom: s.minzoom,
    maxzoom: s.maxzoom,
    labels: (e.labels ?? []) as Region['labels'],
    roam: e.roam === true,
    ...('roamLinks' in e && Array.isArray(e.roamLinks) ? { roamLinks: e.roamLinks as Region['roamLinks'] } : {}),
    states: all.states.map((x) => ({ slug: x.slug, name: x.name, view: (entryFor(x.slug).view ?? x.bounds) as Bbox })),
  };
}
