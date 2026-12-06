// Serves data/published/<state>/index.json at <base>data/<state>.index.json, for every state
// (data/kerala.index.json keeps its address).
import type { APIRoute, GetStaticPaths } from 'astro';
import { loadIndex, stateSlugs } from '../../lib/published';

export const getStaticPaths = (() => stateSlugs().map((state) => ({ params: { state } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) =>
  new Response(JSON.stringify(loadIndex(String(params.state))), { headers: { 'Content-Type': 'application/json' } });
