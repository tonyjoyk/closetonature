// Types of the published data, inferred from the one Zod schema in scripts/data/schema.mjs.
// The schemas here are the loose ones (any state's park slugs); the build checks each state strictly.
import type { z } from 'zod';
import type {
  IndexAnimal as IndexAnimalSchema,
  IndexPark as IndexParkSchema,
  PLACES,
  PublishedAnimal as PublishedAnimalSchema,
  PublishedStates as PublishedStatesSchema,
  StateIndex as StateIndexSchema,
  Version as VersionSchema,
} from '../../scripts/data/schema.mjs';

export type StateIndex = z.infer<typeof StateIndexSchema>;
/** The Kerala name of a state's index, kept while the island still uses it (G6b renames it). */
export type KeralaIndex = StateIndex;
export type IndexAnimal = z.infer<typeof IndexAnimalSchema>;
export type IndexPark = z.infer<typeof IndexParkSchema>;
export type PublishedAnimal = z.infer<typeof PublishedAnimalSchema>;
export type DataVersion = z.infer<typeof VersionSchema>;
export type PublishedStates = z.infer<typeof PublishedStatesSchema>;
export type StateSummary = PublishedStates['states'][number];
export type Place = (typeof PLACES)[number];
export type AnimalGroup = IndexAnimal['group'];
export type FactStatus = PublishedAnimal['name']['status'];
