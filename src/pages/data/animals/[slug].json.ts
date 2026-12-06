// Serves data/published/kerala/animals/<slug>.json at <base>data/animals/<slug>.json (the panel's data).
import type { APIRoute, GetStaticPaths } from 'astro';
import { loadAnimal, loadAnimals } from '../../../lib/published';

export const getStaticPaths = (() => loadAnimals().map((a) => ({ params: { slug: a.slug } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) =>
  new Response(JSON.stringify(loadAnimal(String(params.slug))), { headers: { 'Content-Type': 'application/json' } });
