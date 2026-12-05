// Performance, T14 (plan section 5): largest contentful paint on the local preview, 2.0 s or less.
// The gzip size budget is `npm run check:size` (scripts/check/size-budget.mjs); the roam timings are in roam.spec.ts.
// Timings are local only. The preview is served from this machine, so the number is a floor, not a promise.
import { expect, test, type Page } from '@playwright/test';

const LCP_BUDGET_MS = 2000;

async function lcp(page: Page, path: string): Promise<number> {
  await page.addInitScript(() => {
    (window as unknown as { __lcp: number }).__lcp = 0;
    new PerformanceObserver((list) => {
      const last = list.getEntries().at(-1);
      if (last) (window as unknown as { __lcp: number }).__lcp = last.startTime;
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  });
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(500);
  return page.evaluate(() => (window as unknown as { __lcp: number }).__lcp);
}

test.describe('largest paint', () => {
  for (const [name, path] of [
    ['home', 'in/kerala/'],
    ['an animal page', 'in/kerala/great-hornbill/'],
  ] as const) {
    test(`${name}: ${LCP_BUDGET_MS / 1000} s or less`, async ({ page }) => {
      const samples: number[] = [];
      for (let i = 0; i < 3; i++) samples.push(await lcp(await page.context().newPage(), path));
      samples.sort((a, b) => a - b);
      const median = samples[1];
      console.log(`lcp ${name}: samples ${samples.map((n) => Math.round(n)).join(', ')} ms, median ${Math.round(median)} ms`);
      expect(median).toBeGreaterThan(0);
      expect(median).toBeLessThanOrEqual(LCP_BUDGET_MS);
    });
  }
});
