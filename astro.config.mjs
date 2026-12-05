// Close to Nature, Kerala demo. Frozen after T02 (build plan rule C-3).
// Plan section 2.3: site and base come from here; every URL in src/ goes through url() in src/lib/url.ts.
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';

const base = process.env.SITE_BASE ?? '/closetonature/';

export default defineConfig({
  site: 'https://tonyjoyk.github.io',
  base,
  trailingSlash: 'always',
  output: 'static',
  build: { format: 'directory' },
  integrations: [preact()],
  // No dev toolbar, so screenshots and tests see only the site.
  devToolbar: { enabled: false },
});
