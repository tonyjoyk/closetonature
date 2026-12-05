// Serves data/published/kerala.index.json at <base>data/kerala.index.json.
import type { APIRoute } from 'astro';
import { loadIndex } from '../../lib/published';

export const GET: APIRoute = () => new Response(JSON.stringify(loadIndex()), { headers: { 'Content-Type': 'application/json' } });
