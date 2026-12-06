// Serves the animal records of every state but the default at <base>data/<state>/animals/<slug>.json.
// A shared slug has its own parks in each state, so each state has its own records.
import type { APIRoute, GetStaticPaths } from 'astro';
import { defaultState, loadAnimal, loadAnimals, stateSlugs } from '../../../../lib/published';

export const getStaticPaths = (() =>
  stateSlugs()
    .filter((state) => state !== defaultState())
    .flatMap((state) => loadAnimals(state).map((a) => ({ params: { state, slug: a.slug } })))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) =>
  new Response(JSON.stringify(loadAnimal(String(params.slug), String(params.state))), { headers: { 'Content-Type': 'application/json' } });
