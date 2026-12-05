// Build-time access to data/published/ (written by scripts/data/build-data.mjs).
// Import only from .astro pages and endpoints; never from the island.
import type { DataVersion, KeralaIndex, PublishedAnimal } from './types';

const indexFiles = import.meta.glob<KeralaIndex>('../../data/published/kerala.index.json', { eager: true, import: 'default' });
const versionFiles = import.meta.glob<DataVersion>('../../data/published/version.json', { eager: true, import: 'default' });
const animalFiles = import.meta.glob<PublishedAnimal>('../../data/published/animals/*.json', { eager: true, import: 'default' });

function only<T>(files: Record<string, T>, what: string): T {
  const v = Object.values(files)[0];
  if (!v) throw new Error(`data/published/${what} is missing. Run npm run data:build first.`);
  return v;
}

export const loadIndex = (): KeralaIndex => only(indexFiles, 'kerala.index.json');
export const loadVersion = (): DataVersion => only(versionFiles, 'version.json');
export const loadAnimals = (): PublishedAnimal[] => Object.values(animalFiles).sort((a, b) => a.slug.localeCompare(b.slug));
export function loadAnimal(slug: string): PublishedAnimal {
  const a = loadAnimals().find((x) => x.slug === slug);
  if (!a) throw new Error(`No published animal "${slug}".`);
  return a;
}
