// Build-time access to data/published/<state>/ (written by scripts/data/build-data.mjs).
// Import only from .astro pages and endpoints; never from the island.
// Until G6b adds the state routes, the site shows the default state, Kerala, from data/published/kerala/.
import type { DataVersion, PublishedAnimal, PublishedStates, StateIndex } from './types';

const indexFiles = import.meta.glob<StateIndex>('../../data/published/kerala/index.json', { eager: true, import: 'default' });
const versionFiles = import.meta.glob<DataVersion>('../../data/published/kerala/version.json', { eager: true, import: 'default' });
const animalFiles = import.meta.glob<PublishedAnimal>('../../data/published/kerala/animals/*.json', { eager: true, import: 'default' });
const statesFiles = import.meta.glob<PublishedStates>('../../data/published/states.json', { eager: true, import: 'default' });

function only<T>(files: Record<string, T>, what: string): T {
  const v = Object.values(files)[0];
  if (!v) throw new Error(`data/published/${what} is missing. Run npm run data:build first.`);
  return v;
}

export const loadIndex = (): StateIndex => only(indexFiles, 'kerala/index.json');
export const loadVersion = (): DataVersion => only(versionFiles, 'kerala/version.json');
/** The states with published data, in registry order, for the state menu (G6b). */
export const loadStates = (): PublishedStates => only(statesFiles, 'states.json');
export const loadAnimals = (): PublishedAnimal[] => Object.values(animalFiles).sort((a, b) => a.slug.localeCompare(b.slug));
export function loadAnimal(slug: string): PublishedAnimal {
  const a = loadAnimals().find((x) => x.slug === slug);
  if (!a) throw new Error(`No published animal "${slug}".`);
  return a;
}
