// Types of the published data, inferred from the one Zod schema in scripts/data/schema.mjs.
import type { z } from 'zod';
import type {
  IndexAnimal as IndexAnimalSchema,
  IndexPark as IndexParkSchema,
  KeralaIndex as KeralaIndexSchema,
  PublishedAnimal as PublishedAnimalSchema,
  Version as VersionSchema,
} from '../../scripts/data/schema.mjs';

export type KeralaIndex = z.infer<typeof KeralaIndexSchema>;
export type IndexAnimal = z.infer<typeof IndexAnimalSchema>;
export type IndexPark = z.infer<typeof IndexParkSchema>;
export type PublishedAnimal = z.infer<typeof PublishedAnimalSchema>;
export type DataVersion = z.infer<typeof VersionSchema>;
export type AnimalGroup = IndexAnimal['group'];
export type FactStatus = PublishedAnimal['name']['status'];
