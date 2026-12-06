// Serves the default state's data/published/<state>/version.json at <base>data/version.json.
import type { APIRoute } from 'astro';
import { loadVersion } from '../../lib/published';

export const GET: APIRoute = () => new Response(JSON.stringify(loadVersion()), { headers: { 'Content-Type': 'application/json' } });
