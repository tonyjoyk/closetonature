// Serves the default state's animal records at <base>data/animals/<slug>.json (the panel's data; the address
// stays as it was before there were states). Other states: data/<state>/animals/<slug>.json.
import type { APIRoute, GetStaticPaths } from 'astro';
import { defaultState, loadAnimal, loadAnimals } from '../../../lib/published';

export const getStaticPaths = (() => loadAnimals(defaultState()).map((a) => ({ params: { slug: a.slug } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) =>
  new Response(JSON.stringify(loadAnimal(String(params.slug), defaultState())), { headers: { 'Content-Type': 'application/json' } });
