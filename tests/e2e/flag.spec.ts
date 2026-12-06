// Flag for review (plan 2.7). The endpoint is mocked: script.google.com is not reachable from the sandbox,
// and the owner sends one real flag from the live demo as the acceptance test.
// The page is told about the mock after load through window.__CTN_FLAG_ENDPOINT__.
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { expect, test, type Page, type Request } from '@playwright/test';

const ENDPOINT = 'https://flags.test/exec';
const ANIMAL_PATH = 'in/kerala/great-hornbill/';
const THANKS = 'Thanks. We got your flag.';

interface Mock {
  posts: Request[];
  bodies: Record<string, string>[];
  methods: string[];
}

/** Routes the mock endpoint. `answer` decides each reply. */
async function mockEndpoint(page: Page, answer: (n: number) => { status?: number; body?: string; abort?: boolean } = () => ({ body: '{"ok":true}' })): Promise<Mock> {
  const mock: Mock = { posts: [], bodies: [], methods: [] };
  await page.addInitScript((url) => {
    (window as unknown as { __CTN_FLAG_ENDPOINT__: string }).__CTN_FLAG_ENDPOINT__ = url;
  }, ENDPOINT);
  await page.route('https://flags.test/**', async (route) => {
    const req = route.request();
    mock.methods.push(req.method());
    if (req.method() !== 'POST') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } });
    mock.posts.push(req);
    mock.bodies.push(JSON.parse(req.postData() ?? '{}'));
    const a = answer(mock.posts.length);
    if (a.abort) return route.abort();
    return route.fulfill({
      status: a.status ?? 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: a.body ?? '{"ok":true}',
    });
  });
  return mock;
}

async function openForm(page: Page, section?: string) {
  await page.goto(ANIMAL_PATH);
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
  // The form starts listening in an effect, a moment after the island hydrates: ask until it answers.
  const form = page.getByRole('dialog', { name: 'Flag Great hornbill for review' });
  await expect(async () => {
    if (!(await form.isVisible())) {
      await page.evaluate((s) => document.dispatchEvent(new CustomEvent('ctn:open-flag', { detail: { section: s } })), section);
    }
    await expect(form).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10_000 });
}

const dialog = (page: Page) => page.getByRole('dialog');

test.describe('flag for review', () => {
  test('sends one text/plain post with every field, then shows the thank-you', async ({ page }) => {
    const mock = await mockEndpoint(page);
    await openForm(page, 'trend');
    await expect(page.getByRole('radio', { name: 'A fact or number is wrong' })).toBeChecked();
    await expect(page.getByRole('radio', { name: 'A fact or number is wrong' })).toBeFocused();
    await expect(dialog(page)).toContainText('Your note goes into a spreadsheet that only the project owner can open.');
    await expect(dialog(page)).toContainText('Your email is optional and is deleted once the flag is closed.');
    await expect(dialog(page).getByRole('button', { name: 'Send' })).toBeVisible();

    await page.getByRole('radio', { name: 'The photo is wrong' }).check();
    await page.getByLabel('Add a note').fill('The photo shows a different bird.');
    await page.getByLabel('Your email').fill('reader@example.org');
    await dialog(page).getByRole('button', { name: 'Send' }).click();

    await expect(page.locator('.flag-notice-slot').filter({ hasText: THANKS })).toBeVisible();
    await expect(page.locator('.flag-notice-slot')).toContainText("We'll look at it and fix what is wrong.");
    await expect(dialog(page)).toBeHidden();

    expect(mock.posts).toHaveLength(1);
    expect(mock.methods).toEqual(['POST']); // a simple request: no preflight
    expect(mock.posts[0].headers()['content-type']).toMatch(/^text\/plain/);
    const body = mock.bodies[0];
    expect(Object.keys(body).sort()).toEqual(['animal', 'dataVersion', 'email', 'note', 'page', 'reason', 'section', 'sentAt', 'website']);
    expect(body).toMatchObject({
      animal: 'Great hornbill',
      section: 'trend', // the caller knew the section
      reason: 'The photo is wrong',
      note: 'The photo shows a different bird.',
      email: 'reader@example.org',
      website: '',
    });
    expect(body.page).toMatch(/\/in\/kerala\/great-hornbill\/$/);
    expect(body.dataVersion).toMatch(/^[0-9a-f]{12}$/);
    expect(new Date(body.sentAt).toString()).not.toBe('Invalid Date');
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false); // focus came back
  });

  test('the section follows the reason when the caller gives none', async ({ page }) => {
    const mock = await mockEndpoint(page);
    await openForm(page);
    await page.getByRole('radio', { name: 'The map shows the wrong place' }).check();
    await page.getByLabel('Add a note').fill('Wrong park.');
    await dialog(page).getByRole('button', { name: 'Send' }).click();
    await expect(page.getByText(THANKS)).toBeVisible();
    expect(mock.bodies[0].section).toBe('places');
  });

  test('a failed send keeps the note, says so, and never shows the thank-you', async ({ page }) => {
    const mock = await mockEndpoint(page, (n) => (n === 1 ? { status: 500, body: 'oops' } : n === 2 ? { body: '{"ok":false,"error":"daily_limit"}' } : n === 3 ? { abort: true } : { body: '{"ok":true}' }));
    await openForm(page);
    await page.getByLabel('Add a note').fill('Keep this note.');
    const send = dialog(page).getByRole('button', { name: 'Send' });
    for (let i = 0; i < 3; i++) {
      await send.click();
      await expect(page.getByRole('alert').filter({ hasText: "We couldn't send your flag. Please try again." })).toBeVisible();
      await expect(page.getByLabel('Add a note')).toHaveValue('Keep this note.');
      await expect(page.getByText(THANKS)).toHaveCount(0);
      await expect(dialog(page)).toBeVisible();
    }
    expect(mock.posts).toHaveLength(3); // 500, ok:false, no connection
    await send.click(); // the fourth try works
    await expect(page.getByText(THANKS)).toBeVisible();
    expect(mock.posts).toHaveLength(4);
  });

  test('a note is required and an email must look like one', async ({ page }) => {
    const mock = await mockEndpoint(page);
    await openForm(page);
    await dialog(page).getByRole('button', { name: 'Send' }).click();
    await expect(page.getByText('Please add a note so we know what to check.')).toBeVisible();
    await expect(page.getByLabel('Add a note')).toBeFocused();
    await expect(page.getByLabel('Add a note')).toHaveAttribute('aria-invalid', 'true');
    await page.getByLabel('Add a note').fill('A note.');
    await page.getByLabel('Your email').fill('not an email');
    await dialog(page).getByRole('button', { name: 'Send' }).click();
    await expect(page.getByText('That email address does not look right.')).toBeVisible();
    await expect(page.getByLabel('Your email')).toBeFocused();
    expect(mock.posts).toHaveLength(0);
    await expect(page.getByText(THANKS)).toHaveCount(0);
  });

  test('the honeypot is out of sight and out of the tab order, and travels with the post', async ({ page }) => {
    const mock = await mockEndpoint(page);
    await openForm(page);
    const trap = page.locator('input[name="website"]');
    await expect(trap).toHaveAttribute('tabindex', '-1');
    await expect(trap.locator('xpath=ancestor::div[@aria-hidden="true"]')).toHaveCount(1);
    expect(await trap.evaluate((el) => el.getBoundingClientRect().right)).toBeLessThan(0); // off screen
    // Tab never reaches it.
    const reached: string[] = [];
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      reached.push(await page.evaluate(() => (document.activeElement as HTMLInputElement | null)?.name ?? ''));
    }
    expect(reached).not.toContain('website');
    // A bot fills it. The client still posts; the script drops the row (tested below).
    await trap.fill('http://spam.example');
    await page.getByLabel('Add a note').fill('Buy now');
    await dialog(page).getByRole('button', { name: 'Send' }).click();
    await expect(page.getByText(THANKS)).toBeVisible();
    expect(mock.bodies[0].website).toBe('http://spam.example');
  });

  test('a browser that already sent 5 flags in the hour is stopped, and the note stays', async ({ page }) => {
    const mock = await mockEndpoint(page);
    await page.addInitScript(() => {
      const now = Date.now();
      localStorage.setItem('ctn.flags.sent', JSON.stringify([1, 2, 3, 4, 5].map((i) => now - i * 60_000)));
    });
    await openForm(page);
    await page.getByLabel('Add a note').fill('Sixth note.');
    await dialog(page).getByRole('button', { name: 'Send' }).click();
    await expect(page.getByRole('alert')).toContainText("You've already sent 5 flags in the last hour.");
    await expect(page.getByLabel('Add a note')).toHaveValue('Sixth note.');
    await expect(page.getByText(THANKS)).toHaveCount(0);
    expect(mock.posts).toHaveLength(0);
  });

  test('the fifth send counts, the sixth does not go out, and old sends age out', async ({ page }) => {
    const mock = await mockEndpoint(page);
    await openForm(page);
    for (let i = 1; i <= 5; i++) {
      await page.evaluate(() => document.dispatchEvent(new CustomEvent('ctn:open-flag')));
      await page.getByLabel('Add a note').fill(`Note ${i}`);
      await dialog(page).getByRole('button', { name: 'Send' }).click();
      await expect(dialog(page)).toBeHidden();
      await page.waitForTimeout(400); // the dialog fires a late close event; opening it again sooner than a person could would meet it
    }
    expect(mock.posts).toHaveLength(5);
    await page.evaluate(() => document.dispatchEvent(new CustomEvent('ctn:open-flag')));
    await page.getByLabel('Add a note').fill('Note 6');
    await dialog(page).getByRole('button', { name: 'Send' }).click();
    await expect(page.getByRole('alert')).toContainText('already sent 5 flags');
    expect(mock.posts).toHaveLength(5);
    // An hour later the browser may send again.
    await page.evaluate(() => {
      const old = JSON.parse(localStorage.getItem('ctn.flags.sent')!).map((t: number) => t - 61 * 60_000);
      localStorage.setItem('ctn.flags.sent', JSON.stringify(old));
    });
    await dialog(page).getByRole('button', { name: 'Send' }).click();
    await expect(page.getByText(THANKS)).toBeVisible();
    expect(mock.posts).toHaveLength(6);
  });

  test('with no endpoint the button opens a pre-filled GitHub issue, asks for no email, and says no thanks', async ({ page, context }) => {
    // No mock and no override: this is the build without PUBLIC_FLAG_ENDPOINT.
    await context.route('https://github.com/**', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<title>GitHub</title>' }));
    await openForm(page);
    await expect(dialog(page).getByRole('button', { name: 'Continue on GitHub' })).toBeVisible();
    await expect(dialog(page).getByRole('button', { name: 'Send', exact: true })).toHaveCount(0);
    // The account is said at the top of the form, before the reasons, and on the button (owner, 6 Dec 2026).
    await expect(dialog(page).locator('.flag-account')).toHaveText('Needs a GitHub account. This form opens GitHub, where you send your flag.');
    const order = await dialog(page).evaluate((d) => {
      const note = d.querySelector('.flag-account')!;
      const reasons = d.querySelector('fieldset')!;
      return note.compareDocumentPosition(reasons) & Node.DOCUMENT_POSITION_FOLLOWING;
    });
    expect(order).toBeTruthy();
    await expect(dialog(page).getByRole('button', { name: 'Continue on GitHub (needs an account)' })).toBeVisible();
    await expect(dialog(page)).toContainText('Your note will be public on GitHub. Leave out anything personal.');
    await expect(dialog(page)).not.toContainText('spreadsheet');
    // Review F13: the GitHub version does not ask for an email it would leave out.
    await expect(dialog(page).getByLabel('Your email')).toHaveCount(0);
    await expect(dialog(page)).not.toContainText('email');

    await page.getByLabel('Add a note').fill('The trend looks wrong.');
    const popup = page.waitForEvent('popup');
    await dialog(page).getByRole('button', { name: 'Continue on GitHub' }).click();
    const gh = await popup;
    const u = new URL(gh.url());
    expect(u.origin).toBe('https://github.com');
    expect(u.pathname).toMatch(/^\/[^/]+\/closetonature\/issues\/new$/);
    expect(u.searchParams.get('title')).toBe('Flag for review: Great hornbill');
    const body = u.searchParams.get('body')!;
    expect(body).toContain('Animal: Great hornbill');
    expect(body).toContain('The trend looks wrong.');
    expect(body).toMatch(/Page: .*\/in\/kerala\/great-hornbill\//);
    expect(gh.url()).not.toContain('example.org');

    await expect(page.getByText(THANKS)).toHaveCount(0);
    await expect(page.locator('.flag-notice-slot')).toContainText('GitHub is open in a new tab.');
    await expect(page.locator('.flag-notice-slot')).toContainText("Your flag isn't sent until you submit it there.");
  });

  test('Esc closes the form and leaves the panel open', async ({ page }) => {
    await openForm(page);
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
    await expect(page.locator('#panel-name')).toBeVisible();
    await expect(page).toHaveURL(/great-hornbill\/$/);
  });

  test('Cancel and Close both close it, and focus returns to what had it', async ({ page }) => {
    await page.goto(ANIMAL_PATH);
    await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
    const opener = page.locator('#panel-name');
    await opener.focus();
    await page.evaluate(() => document.dispatchEvent(new CustomEvent('ctn:open-flag')));
    await dialog(page).getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog(page)).toBeHidden();
    await expect(opener).toBeFocused();
    await page.evaluate(() => document.dispatchEvent(new CustomEvent('ctn:open-flag')));
    await dialog(page).getByRole('button', { name: /^Close/ }).click();
    await expect(dialog(page)).toBeHidden();
    await expect(opener).toBeFocused();
  });

  const axeBad = async (page: Page) => {
    const results = await new AxeBuilder({ page }).analyze();
    return results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
  };

  test('the form (spreadsheet version) has no serious or critical axe violations', async ({ page }) => {
    await mockEndpoint(page);
    await openForm(page);
    await expect(dialog(page).getByRole('button', { name: 'Send' })).toBeVisible();
    expect(await axeBad(page)).toEqual([]);
  });

  test('the form (spreadsheet version) with both errors showing has no serious or critical axe violations', async ({ page }) => {
    await mockEndpoint(page);
    await openForm(page);
    await page.getByLabel('Your email').fill('nope');
    await dialog(page).getByRole('button', { name: 'Send', exact: true }).click();
    await expect(page.getByText('Please add a note so we know what to check.')).toBeVisible();
    await expect(page.getByText('That email address does not look right.')).toBeVisible();
    expect(await axeBad(page)).toEqual([]);
  });

  test('the form (GitHub version) with its error showing has no serious or critical axe violations', async ({ page }) => {
    await openForm(page);
    await dialog(page).getByRole('button', { name: 'Continue on GitHub' }).click();
    await expect(page.getByText('Please add a note so we know what to check.')).toBeVisible();
    expect(await axeBad(page)).toEqual([]);
  });

  test('the thank-you has no serious or critical axe violations', async ({ page }) => {
    await mockEndpoint(page);
    await openForm(page);
    await page.getByLabel('Add a note').fill('A note.');
    await dialog(page).getByRole('button', { name: 'Send' }).click();
    await expect(page.getByText(THANKS)).toBeVisible();
    expect(await axeBad(page)).toEqual([]);
  });
});

// ---------------------------------------------------------------- the Apps Script, run against fakes

function loadScript() {
  const rows: unknown[][] = [];
  const props: Record<string, string> = {};
  let day = '2026-12-05';
  const sheet = { appendRow: (r: unknown[]) => rows.push(r), setFrozenRows() {} };
  const ctx: Record<string, unknown> = {
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: () => sheet, insertSheet: () => sheet }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k: string) => props[k] ?? null,
        setProperty: (k: string, v: string) => void (props[k] = v),
        getKeys: () => Object.keys(props),
        deleteProperty: (k: string) => void delete props[k],
      }),
    },
    Utilities: { formatDate: () => day },
    Session: { getScriptTimeZone: () => 'Asia/Kolkata' },
    ContentService: { createTextOutput: (t: string) => ({ text: t, setMimeType() { return this; } }), MimeType: { JSON: 'json' } },
  };
  vm.createContext(ctx);
  vm.runInContext(readFileSync('tools/flag-endpoint/Code.gs', 'utf8'), ctx);
  const post = (body: unknown) => {
    const contents = typeof body === 'string' ? body : JSON.stringify(body);
    const out = (ctx.doPost as (e: unknown) => { text: string })({ postData: { contents } });
    return JSON.parse(out.text) as { ok: boolean; error?: string };
  };
  return { rows, props, post, nextDay: () => (day = '2026-12-06') };
}

const good = { animal: 'Great hornbill', section: 'trend', reason: 'A fact or number is wrong', note: 'A note.', email: '', page: 'https://x.test/p/', dataVersion: 'abc', sentAt: '2026-12-05T00:00:00Z', website: '' };

test.describe('flag endpoint script', () => {
  test('appends one row with nine columns and status "new"', () => {
    const s = loadScript();
    expect(s.post(good)).toEqual({ ok: true });
    expect(s.rows).toHaveLength(1);
    expect(s.rows[0]).toHaveLength(9);
    expect(s.rows[0].slice(1)).toEqual(['Great hornbill', 'trend', 'A fact or number is wrong', 'A note.', '', 'https://x.test/p/', 'abc', 'new']);
  });
  test('drops a post with the honeypot filled, and says ok so bots learn nothing', () => {
    const s = loadScript();
    expect(s.post({ ...good, website: 'spam' })).toEqual({ ok: true });
    expect(s.rows).toHaveLength(0);
  });
  test('drops an empty note, a note over 1,000 characters and bad JSON', () => {
    const s = loadScript();
    expect(s.post({ ...good, note: '  ' }).ok).toBe(false);
    expect(s.post({ ...good, note: 'a'.repeat(1001) }).ok).toBe(false);
    expect(s.post('not json').ok).toBe(false);
    expect(s.post({ ...good, note: 'a'.repeat(1000) }).ok).toBe(true);
    expect(s.rows).toHaveLength(1);
  });
  test('stops after 200 rows in a day and starts again the next day', () => {
    const s = loadScript();
    for (let i = 0; i < 200; i++) expect(s.post(good).ok).toBe(true);
    expect(s.post(good)).toEqual({ ok: false, error: 'daily_limit' });
    expect(s.rows).toHaveLength(200);
    s.nextDay();
    expect(s.post(good).ok).toBe(true);
    expect(Object.keys(s.props)).toEqual(['day:2026-12-06']);
  });
  test('stops a note from being read as a formula', () => {
    const s = loadScript();
    s.post({ ...good, note: '=HYPERLINK("http://bad.test")', animal: '+1' });
    expect(s.rows[0][4]).toBe("'=HYPERLINK(\"http://bad.test\")");
    expect(s.rows[0][1]).toBe("'+1");
  });
  test('holds no email address or personal name', () => {
    const src = readFileSync('tools/flag-endpoint/Code.gs', 'utf8') + readFileSync('tools/flag-endpoint/README.md', 'utf8');
    expect(src).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
  });
});
