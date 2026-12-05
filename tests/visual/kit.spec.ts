// Kit page checks (T03). Run: SITE_BASE=/closetonature/ npm run build && npm run test:visual
// 1. Screenshots of every kit section at 1280 x 720, saved to test-results/kit/ for a person to look at.
// 2. axe: no serious or critical issue on the kit page, also with the modal dialog open.
// 3. Contrast, measured and not estimated: every token pair from the colours the browser computed,
//    and pins, dots and focus rings from the pixels the browser painted over three crops of the base map.
// 4. Faded pins and dots use no opacity (LR-S14). Targets meet the size floor (CH-44).
// 5. Popover, Menu and Dialog work by keyboard, and Esc closes the top layer only.
// The measured numbers are written to test-results/kit/contrast.json; DESIGN.md quotes them.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';

const OUT = join('test-results', 'kit');
const KIT = 'dev/kit/';
const THEMES = ['theme-contour', 'theme-mono'] as const;
const CROPS = ['forest', 'land', 'sea'] as const;

type RGB = [number, number, number];
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = ([r, g, b]: RGB) => 0.2126 * lin(r / 255) + 0.7152 * lin(g / 255) + 0.0722 * lin(b / 255);
const ratioL = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const ratio = (a: RGB, b: RGB) => ratioL(lum(a), lum(b));
/** Round down, so a table never shows a ratio better than the measured one. */
const floor2 = (n: number) => Math.floor(n * 100) / 100;
const parseRgb = (s: string): { rgb: RGB; alpha: number } => {
  const n = (s.match(/[\d.]+/g) ?? []).map(Number);
  return { rgb: [n[0], n[1], n[2]], alpha: n.length > 3 ? n[3] : 1 };
};

async function openKit(page: Page) {
  await page.goto(KIT);
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
  await page.evaluate(() => document.fonts.ready);
}

interface Shot {
  data: Buffer;
  width: number;
  height: number;
}
async function shoot(page: Page, clip: { x: number; y: number; width: number; height: number }): Promise<Shot> {
  const png = await page.screenshot({ clip, animations: 'disabled' });
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}
function px(shot: Shot, x: number, y: number): RGB {
  // The pixel that contains the point (x, y).
  const xi = Math.min(shot.width - 1, Math.max(0, Math.floor(x)));
  const yi = Math.min(shot.height - 1, Math.max(0, Math.floor(y)));
  const i = (yi * shot.width + xi) * 3;
  return [shot.data[i], shot.data[i + 1], shot.data[i + 2]];
}
/** Samples along one ray from a centre; returns the darkest or lightest pixel in a band of radii. */
function band(shot: Shot, cx: number, cy: number, deg: number, radii: number[], pick: 'dark' | 'light'): RGB {
  const t = (deg * Math.PI) / 180;
  let best: RGB | null = null;
  for (const r of radii) {
    const p = px(shot, cx + r * Math.cos(t), cy + r * Math.sin(t));
    if (!best || (pick === 'dark' ? lum(p) < lum(best) : lum(p) > lum(best))) best = p;
  }
  return best as RGB;
}
/** Weakest contrast, over a set of rays, between a dark band and a light band. */
function weakest(shot: Shot, cx: number, cy: number, angles: number[], darkRadii: number[], lightRadii: number[]): number {
  let min = Infinity;
  for (const a of angles) {
    min = Math.min(min, ratio(band(shot, cx, cy, a, darkRadii, 'dark'), band(shot, cx, cy, a, lightRadii, 'light')));
  }
  return min;
}
const range = (from: number, to: number, step: number) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
// Rays on the left side of a pin: clear of the pointer (below) and the badge (top right). 0 is east, 90 is down.
const PIN_RAYS = range(130, 260, 10);
const ALL_RAYS = range(0, 350, 10);

test.describe('kit page', () => {
  test.beforeAll(() => mkdirSync(OUT, { recursive: true }));

  test('screenshots of every section at 1280 x 720', async ({ page }) => {
    await openKit(page);
    const ids = await page.locator('.kit-head, .kit-section').evaluateAll((els) => els.map((el, i) => el.id || `head-${i}`));
    expect(ids.length).toBeGreaterThan(8);
    let n = 0;
    for (const id of ids) {
      const el = id.startsWith('head-') ? page.locator('.kit-head') : page.locator(`[id="${id}"]`);
      await el.scrollIntoViewIfNeeded();
      const box = await el.boundingBox();
      expect(box, id).not.toBeNull();
      // One viewport per section, from the top of the section.
      await page.evaluate((y) => window.scrollTo(0, y), Math.max(0, (await el.evaluate((e) => e.getBoundingClientRect().top + window.scrollY)) - 8));
      await page.screenshot({ path: join(OUT, `${String(++n).padStart(2, '0')}-${id}.png`), animations: 'disabled' });
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: join(OUT, '00-full.png'), fullPage: true, animations: 'disabled' });
    // No sideways scroll at 1280 px.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test('axe finds no serious or critical issue', async ({ page }) => {
    await openKit(page);
    const check = async (label: string) => {
      const results = await new AxeBuilder({ page }).analyze();
      const bad = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(bad.map((v) => `${label}: ${v.id}: ${v.help} (${v.nodes.map((x) => x.target.join(' ')).join(', ')})`)).toEqual([]);
    };
    await check('kit');
    await page.getByTestId('kit-open-dialog').click();
    await expect(page.locator('dialog.ui-dialog[open]:not([data-inline])')).toBeVisible();
    await check('kit with the dialog open');
    await page.keyboard.press('Escape');
    await page.locator('#kit-theme').click();
    await check('kit in the mono look');
  });

  test('token pairs meet their contrast floor, measured from computed colours', async ({ page }) => {
    await openKit(page);
    const rows = await page.locator('tr[data-pair]').evaluateAll((trs) =>
      trs.map((tr) => {
        const sample = tr.querySelector('.kit-pair') as HTMLElement;
        const cs = getComputedStyle(sample);
        return {
          theme: (tr.closest('[data-contrast-table]') as HTMLElement).dataset.contrastTable as string,
          kind: (tr as HTMLElement).dataset.kind as string,
          use: (tr.querySelector('th') as HTMLElement).textContent as string,
          fg: (tr as HTMLElement).dataset.fg as string,
          bg: (tr as HTMLElement).dataset.bg as string,
          min: Number((tr as HTMLElement).dataset.min),
          color: cs.color,
          background: cs.backgroundColor,
          shown: (tr as HTMLElement).dataset.measured,
        };
      }),
    );
    expect(rows.length).toBeGreaterThanOrEqual(50);
    const out = rows.map((r) => {
      const fg = parseRgb(r.color);
      const bg = parseRgb(r.background);
      expect(fg.alpha, `${r.theme} ${r.fg} is opaque`).toBe(1);
      expect(bg.alpha, `${r.theme} ${r.bg} is opaque`).toBe(1);
      const measured = floor2(ratio(fg.rgb, bg.rgb));
      return { theme: r.theme, kind: r.kind, use: r.use, fg: r.fg, bg: r.bg, fgColour: r.color, bgColour: r.background, min: r.min, ratio: measured, shownOnPage: Number(r.shown) };
    });
    writeFileSync(join(OUT, 'contrast-tokens.json'), JSON.stringify(out, null, 2));
    for (const r of out) {
      expect(r.ratio, `${r.theme}: ${r.use} (${r.fg} on ${r.bg})`).toBeGreaterThanOrEqual(r.min);
      // The page shows the same number it was tested with.
      expect(r.shownOnPage).toBeCloseTo(r.ratio, 2);
    }
  });

  test('pins, dots and focus rings reach 3 to 1 on each map crop, measured from painted pixels', async ({ page }) => {
    await openKit(page);
    const results: Record<string, unknown>[] = [];
    for (const theme of THEMES) {
      const tokens = await page.locator(`section[data-theme="${theme}"]`).evaluate((el) => {
        // A fresh probe for each token, read from inside the themed section.
        const read = (name: string) => {
          const probe = document.createElement('span');
          probe.style.backgroundColor = `var(${name})`;
          el.appendChild(probe);
          const value = getComputedStyle(probe).backgroundColor;
          probe.remove();
          return value;
        };
        return { halo: read('--halo'), ink: read('--ink'), fadedFill: read('--map-faded-fill'), fadedLine: read('--map-faded-line'), focus: read('--focus') };
      });
      expect(new Set(Object.values(tokens)).size, JSON.stringify(tokens)).toBeGreaterThanOrEqual(3);
      const halo = parseRgb(tokens.halo).rgb;
      const ink = parseRgb(tokens.ink).rgb;
      const fadedFill = parseRgb(tokens.fadedFill).rgb;
      const fadedLine = parseRgb(tokens.fadedLine).rgb;

      for (const crop of CROPS) {
        const fig = page.locator(`figure.kit-crop[data-theme="${theme}"][data-crop="${crop}"]`);
        await fig.scrollIntoViewIfNeeded();
        const bg = fig.locator('.kit-crop-bg');
        const clip = (await bg.boundingBox())!;
        // The crop with nothing on it: every map pixel a mark could sit on.
        await fig.evaluate((el) => el.querySelectorAll<HTMLElement>('.kit-marks').forEach((m) => (m.style.visibility = 'hidden')));
        const clean = await shoot(page, clip);
        await fig.evaluate((el) => el.querySelectorAll<HTMLElement>('.kit-marks').forEach((m) => (m.style.visibility = '')));
        const shot = await shoot(page, clip);

        // For every map pixel: the better of (halo against the map) and (outline against the map).
        // The other of the two is then the edge that carries the mark, and it is measured below.
        let minL = 1;
        let maxL = 0;
        let sumL = 0;
        let weakestNormal = Infinity;
        let weakestFaded = Infinity;
        const count = clean.width * clean.height;
        for (let i = 0; i < count; i++) {
          const L = lum([clean.data[i * 3], clean.data[i * 3 + 1], clean.data[i * 3 + 2]]);
          minL = Math.min(minL, L);
          maxL = Math.max(maxL, L);
          sumL += L;
          weakestNormal = Math.min(weakestNormal, Math.max(ratioL(L, lum(halo)), ratioL(L, lum(ink))));
          weakestFaded = Math.min(weakestFaded, Math.max(ratioL(L, lum(fadedFill)), ratioL(L, lum(fadedLine))));
        }

        const centre = async (mark: string, half: number) => {
          const b = (await fig.locator(`[data-mark="${mark}"] button`).boundingBox())!;
          return { x: b.x - clip.x + half, y: b.y - clip.y + half, box: b };
        };
        const pinN = await centre('pin-normal', 24);
        const pinS = await centre('pin-selected', 24);
        const pinF = await centre('pin-focused', 24);
        const pinR = await centre('pin-ring', 24);
        const pinX = await centre('pin-faded', 24);
        const dotN = await centre('dot-normal', 16);
        const dotS = await centre('dot-selected', 16);
        const dotF = await centre('dot-focused', 16);
        const dotX = await centre('dot-faded', 16);
        const ctl = await centre('ctl', 20);

        const row = {
          theme,
          crop,
          mapLuminance: { darkest: floor2(minL), mean: floor2(sumL / count), lightest: floor2(maxL) },
          // Painted pixels: the ink ring against the white halo next to it.
          pinRingVsHalo: floor2(weakest(shot, pinN.x, pinN.y, PIN_RAYS, range(17.5, 20, 0.5), [21.5, 22, 22.5])),
          selectedRingVsHalo: floor2(weakest(shot, pinS.x, pinS.y, PIN_RAYS, range(17, 20, 0.5), [21.5, 22, 22.5])),
          // Any map pixel in the crop against the better of halo and ring.
          pinVsMapWeakestPixel: floor2(weakestNormal),
          // Painted pixels: the faded outline against the paper disc inside it and the paper edge outside it.
          fadedLineVsDisc: floor2(weakest(shot, pinX.x, pinX.y, PIN_RAYS, range(17.5, 20, 0.5), [14, 15])),
          fadedLineVsEdge: floor2(weakest(shot, pinX.x, pinX.y, PIN_RAYS, range(17.5, 20, 0.5), [20.5, 21])),
          fadedVsMapWeakestPixel: floor2(weakestFaded),
          // Painted pixels: the focus ring against the white on both sides of it.
          pinFocusVsInnerWhite: floor2(weakest(shot, pinF.x, pinF.y, PIN_RAYS, [26.5], [23.5, 24])),
          pinFocusVsOuterWhite: floor2(weakest(shot, pinF.x, pinF.y, PIN_RAYS, [26.5], [29, 29.5])),
          // The dashed ring: its dashes against the white under them.
          dashedRingVsWhite: floor2(
            Math.max(...range(0, 359, 1).map((a) => ratio(band(shot, pinR.x, pinR.y, a === 0 ? 180 : 130 + (a % 130), [26], 'dark'), halo))),
          ),
          dotVsHalo: floor2(weakest(shot, dotN.x, dotN.y, ALL_RAYS, [0, 1, 2], [6, 6.5])),
          selectedDotVsHalo: floor2(weakest(shot, dotS.x, dotS.y, ALL_RAYS, [0, 1, 2], [7, 7.5])),
          fadedDotLineVsFill: floor2(weakest(shot, dotX.x, dotX.y, ALL_RAYS, [4.5, 5, 5.5], [0, 1])),
          dotFocusVsInnerWhite: floor2(weakest(shot, dotF.x, dotF.y, ALL_RAYS, [10.5], [8, 8.5])),
          dotFocusVsOuterWhite: floor2(weakest(shot, dotF.x, dotF.y, ALL_RAYS, [10.5], [13])),
          // Map control in focus: ring is 2 to 5 px outside the 40 px control, white edge 5 to 7 px outside.
          controlFocusVsOuterWhite: floor2(ratio(px(shot, ctl.x - 23.5, ctl.y), px(shot, ctl.x - 26, ctl.y))),
          controlOutlineVsFill: floor2(ratio(px(shot, ctl.x - 19.5, ctl.y), px(shot, ctl.x - 14, ctl.y))),
        };
        results.push(row);

      }
    }
    writeFileSync(join(OUT, 'contrast-map.json'), JSON.stringify(results, null, 2));
    for (const row of results as Record<string, number | string>[]) {
      const label = `${row.theme} on ${row.crop}`;
      expect(row.pinRingVsHalo, `${label}: pin ring against halo`).toBeGreaterThanOrEqual(3);
      expect(row.selectedRingVsHalo, `${label}: selected ring against halo`).toBeGreaterThanOrEqual(3);
      expect(row.pinVsMapWeakestPixel, `${label}: pin against the weakest map pixel`).toBeGreaterThanOrEqual(3);
      expect(row.fadedLineVsDisc, `${label}: faded outline against its disc`).toBeGreaterThanOrEqual(3);
      expect(row.fadedLineVsEdge, `${label}: faded outline against its paper edge`).toBeGreaterThanOrEqual(3);
      expect(row.fadedVsMapWeakestPixel, `${label}: faded pin against the weakest map pixel`).toBeGreaterThanOrEqual(3);
      expect(row.pinFocusVsInnerWhite, `${label}: pin focus ring, inner edge`).toBeGreaterThanOrEqual(3);
      expect(row.pinFocusVsOuterWhite, `${label}: pin focus ring, outer edge`).toBeGreaterThanOrEqual(3);
      expect(row.dashedRingVsWhite, `${label}: dashed ring`).toBeGreaterThanOrEqual(3);
      expect(row.dotVsHalo, `${label}: dot against halo`).toBeGreaterThanOrEqual(3);
      expect(row.selectedDotVsHalo, `${label}: selected dot against halo`).toBeGreaterThanOrEqual(3);
      expect(row.fadedDotLineVsFill, `${label}: faded dot outline against its fill`).toBeGreaterThanOrEqual(3);
      expect(row.dotFocusVsInnerWhite, `${label}: dot focus ring, inner edge`).toBeGreaterThanOrEqual(3);
      expect(row.dotFocusVsOuterWhite, `${label}: dot focus ring, outer edge`).toBeGreaterThanOrEqual(3);
      expect(row.controlFocusVsOuterWhite, `${label}: map control focus ring`).toBeGreaterThanOrEqual(3);
      expect(row.controlOutlineVsFill, `${label}: map control outline`).toBeGreaterThanOrEqual(3);
    }
  });

  test('faded pins and dots are opaque, and the halo is 4 px or less (LR-S14)', async ({ page }) => {
    await openKit(page);
    const report = await page.locator('.ui-pin[data-state="faded"], .ui-dot[data-state="faded"]').evaluateAll((els) =>
      els.map((el) => {
        const problems: string[] = [];
        const check = (node: Element, pseudo?: string) => {
          const cs = getComputedStyle(node, pseudo);
          if (pseudo && cs.content === 'none') return;
          const where = `${node.tagName.toLowerCase()}.${node.getAttribute('class') ?? ''}${pseudo ?? ''}`;
          if (cs.opacity !== '1') problems.push(`${where} opacity ${cs.opacity}`);
          if (cs.filter !== 'none') problems.push(`${where} filter ${cs.filter}`);
          if (cs.mixBlendMode !== 'normal') problems.push(`${where} blend ${cs.mixBlendMode}`);
          for (const prop of ['fillOpacity', 'strokeOpacity'] as const) if (cs[prop] !== '1') problems.push(`${where} ${prop} ${cs[prop]}`);
          for (const prop of ['color', 'backgroundColor', 'borderTopColor', 'fill', 'stroke'] as const) {
            const m = cs[prop].match(/rgba\([^)]*,\s*([\d.]+)\)/);
            // A fully clear colour paints nothing; a partly clear one would let the map through.
            if (m && Number(m[1]) > 0 && Number(m[1]) < 1) problems.push(`${where} ${prop} ${cs[prop]}`);
          }
        };
        // The mark, everything inside it, and everything above it up to the map crop.
        for (const node of [el, ...el.querySelectorAll('*')]) {
          check(node);
          check(node, '::before');
          check(node, '::after');
        }
        for (let p = el.parentElement; p && !p.classList.contains('kit-crop'); p = p.parentElement) check(p);
        return problems;
      }),
    );
    expect(report.length).toBe(12);
    expect(report.flat()).toEqual([]);

    const halo = await page.locator('.ui-pin[data-state="normal"]').first().evaluate((el) => {
      const h = getComputedStyle(el.querySelector('.ui-pin-halo') as Element);
      const b = getComputedStyle(el.querySelector('.ui-pin-body') as Element);
      return (parseFloat(h.strokeWidth) - parseFloat(b.strokeWidth)) / 2;
    });
    expect(halo).toBeLessThanOrEqual(4);
  });

  test('targets meet the size floor (CH-44)', async ({ page }) => {
    await openKit(page);
    const sizes = async (selector: string) => page.locator(selector).evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return [r.width, r.height]; }));
    for (const [w, h] of await sizes('.ui-pin, .ui-dot')) {
      expect(w).toBeGreaterThanOrEqual(32);
      expect(h).toBeGreaterThanOrEqual(32);
    }
    for (const [w, h] of await sizes('button.ui-btn--square')) {
      expect(w).toBeGreaterThanOrEqual(40);
      expect(h).toBeGreaterThanOrEqual(40);
    }
    for (const [, h] of await sizes('button.ui-chip, a.ui-chip')) expect(h).toBeGreaterThanOrEqual(32);
    for (const [, h] of await sizes('button.ui-btn:not(.ui-btn--sm):visible')) expect(h).toBeGreaterThanOrEqual(40);
    for (const [w, h] of await sizes('button.ui-btn--sm:visible')) {
      expect(w).toBeGreaterThanOrEqual(32);
      expect(h).toBeGreaterThanOrEqual(32);
    }
    // Body text is at least 15 px.
    expect(await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize))).toBeGreaterThanOrEqual(15);
  });

  test('fonts are served by the site itself', async ({ page }) => {
    const other: string[] = [];
    page.on('request', (r) => {
      const u = new URL(r.url());
      if (u.protocol.startsWith('http') && u.host !== new URL(page.url() === 'about:blank' ? r.url() : page.url()).host) other.push(r.url());
    });
    await openKit(page);
    const families = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/["']/g, '')));
    expect(families).toEqual(expect.arrayContaining(['Fraunces Variable', 'Instrument Sans Variable', 'DM Mono']));
    expect(other).toEqual([]);
  });

  test('popover, menu and dialog work by keyboard, and Esc closes the top layer only', async ({ page }) => {
    await openKit(page);
    // Record whether an Esc press reaches the window unhandled, the way App.tsx would see it.
    await page.evaluate(() => {
      (window as unknown as { escSeen: number }).escSeen = 0;
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !e.defaultPrevented) (window as unknown as { escSeen: number }).escSeen++;
      });
    });
    const escSeen = () => page.evaluate(() => (window as unknown as { escSeen: number }).escSeen);

    // Popover: Enter opens, Esc closes and returns focus.
    const side = page.locator('#kit-panel .kit-side');
    const info = side.getByRole('button', { name: 'About the risk of extinction' });
    await info.focus();
    await page.keyboard.press('Enter');
    await expect(info).toHaveAttribute('aria-expanded', 'true');
    await expect(side.getByText('Risk is about the animal, not about danger to you.')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(info).toHaveAttribute('aria-expanded', 'false');
    await expect(info).toBeFocused();
    expect(await escSeen()).toBe(0);
    // Hover alone does not open it.
    await info.hover();
    await expect(info).toHaveAttribute('aria-expanded', 'false');

    // Menu: Down opens on the ticked item, arrows move, Esc closes and returns focus.
    const sort = page.getByRole('button', { name: 'Sort by: Easiest to spot' });
    await sort.focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menuitemradio', { name: 'Easiest to spot' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menuitemradio', { name: 'Name, A to Z' })).toBeFocused();
    await page.keyboard.press('End');
    await expect(page.getByRole('menuitemradio', { name: 'Most at risk' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(sort).toHaveAttribute('aria-expanded', 'false');
    await expect(sort).toBeFocused();
    expect(await escSeen()).toBe(0);

    // Dialog: opens modal, focus stays inside, Esc closes and returns focus to the opener.
    const opener = page.getByTestId('kit-open-dialog');
    await opener.focus();
    await page.keyboard.press('Enter');
    const dialog = page.locator('dialog.ui-dialog[open]:not([data-inline])');
    await expect(dialog).toBeVisible();
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement?.closest('dialog:not([data-inline])') || document.activeElement === document.body)).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();
    expect(await escSeen()).toBe(0);
  });
});
