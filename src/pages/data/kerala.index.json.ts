// Serves data/published/kerala/index.json at <base>data/kerala.index.json (the address stays as it was).
import type { APIRoute } from 'astro';
import { loadIndex } from '../../lib/published';

export const GET: APIRoute = () => new Response(JSON.stringify(loadIndex()), { headers: { 'Content-Type': 'application/json' } });
