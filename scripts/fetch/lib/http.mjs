// A small, polite HTTP client for the fetch scripts (build plan T06, item 5).
// - One descriptive User-Agent with a generic client name and the repo URL.
// - A minimum gap between requests to the same host, widened after a 429.
// - Three retries on network errors, 429 and 5xx, honouring Retry-After (capped).
// - Network failures surface as NetworkError, so scripts can say "cannot reach host" and stop
//   before they touch the last good snapshot.
import { spawnSync } from 'node:child_process';

export const USER_AGENT = 'CloseToNatureDataBot/0.1 (+https://github.com/tonyjoyk/closetonature)';

const RETRY_STATUS = new Set([429, 500, 502, 503, 504]);

export class NetworkError extends Error {
  /** @param {string} host @param {string} detail */
  constructor(host, detail) {
    super(`cannot reach ${host}: ${detail}`);
    this.name = 'NetworkError';
    this.host = host;
    this.detail = detail;
  }
}

export class HttpError extends Error {
  /** @param {string} url @param {number} status */
  constructor(url, status) {
    super(`HTTP ${status} from ${url}`);
    this.name = 'HttpError';
    this.url = url;
    this.status = status;
  }
}

/** A short, readable reason for a failed fetch (no stack traces in the log). */
export function describeFetchError(e) {
  if (e?.name === 'TimeoutError' || e?.name === 'AbortError') return 'timed out';
  const c = e?.cause;
  const code = c?.code && c.code !== 0 ? String(c.code) : '';
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') return `the host name did not resolve (${code})`;
  if (code === 'ECONNREFUSED') return 'the connection was refused (ECONNREFUSED)';
  if (code === 'ECONNRESET') return 'the connection was reset (ECONNRESET)';
  if (c?.message === 'Request was cancelled.') return 'the proxy refused the connection (host not allowed)';
  return [code, c?.message ?? e?.message ?? String(e)].filter(Boolean).join(' ');
}

/** Seconds from a Retry-After header (seconds or HTTP date), or null. */
export function retryAfterMs(header, now = Date.now()) {
  if (!header) return null;
  const s = Number(header);
  if (Number.isFinite(s)) return Math.max(0, s * 1000);
  const t = Date.parse(header);
  return Number.isFinite(t) ? Math.max(0, t - now) : null;
}

const defaultSleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Node's fetch ignores HTTPS_PROXY unless NODE_USE_ENV_PROXY=1 is set at start-up (Node 22.21+).
 * Behind a proxy (this sandbox), re-run the current script once with it set. In GitHub Actions
 * there is no proxy and this does nothing.
 */
export function ensureProxySupport() {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  if (!proxy || process.env.NODE_USE_ENV_PROXY === '1') return;
  const r = spawnSync(process.execPath, [...process.execArgv, ...process.argv.slice(1)], {
    stdio: 'inherit',
    env: { ...process.env, NODE_USE_ENV_PROXY: '1', NODE_NO_WARNINGS: '1' },
  });
  process.exit(r.status ?? 1);
}

/**
 * @param {{
 *   minIntervalMs?: Record<string, number>, // per host; key "default" for the rest
 *   retries?: number,
 *   timeoutMs?: number,
 *   maxWaitMs?: number,
 *   fetchImpl?: typeof fetch,
 *   sleep?: (ms: number) => Promise<void>,
 *   log?: (msg: string) => void,
 * }} [options]
 */
export function createClient(options = {}) {
  const {
    minIntervalMs = {},
    retries = 3,
    timeoutMs = 60_000,
    maxWaitMs = 60_000,
    fetchImpl = fetch,
    sleep = defaultSleep,
    log = () => {},
  } = options;
  const gap = new Map(); // host -> current gap in ms
  const next = new Map(); // host -> earliest time of the next request
  let requests = 0;

  const gapFor = (host) => gap.get(host) ?? minIntervalMs[host] ?? minIntervalMs.default ?? 1000;

  async function throttle(host) {
    const wait = (next.get(host) ?? 0) - Date.now();
    if (wait > 0) await sleep(wait);
    next.set(host, Date.now() + gapFor(host));
  }

  /**
   * Fetches with throttling and retries. Returns the last response, whatever its status.
   * Throws NetworkError when the host could not be reached after all retries.
   * @param {string} url
   * @param {RequestInit & { accept?: string }} [init]
   */
  async function raw(url, init = {}) {
    const host = new URL(url).host;
    const { accept, headers, ...rest } = init;
    let lastError = '';
    for (let attempt = 0; attempt <= retries; attempt++) {
      await throttle(host);
      requests += 1;
      let res;
      try {
        res = await fetchImpl(url, {
          redirect: 'follow',
          ...rest,
          headers: { 'user-agent': USER_AGENT, ...(accept ? { accept } : {}), ...(headers ?? {}) },
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch (e) {
        lastError = describeFetchError(e);
        if (attempt < retries) {
          const wait = 1000 * 2 ** attempt;
          log(`  ${host}: ${lastError}; retry ${attempt + 1} of ${retries} in ${Math.round(wait / 1000)} s`);
          await sleep(wait);
          continue;
        }
        throw new NetworkError(host, lastError);
      }
      if (RETRY_STATUS.has(res.status) && attempt < retries) {
        if (res.status === 429) gap.set(host, Math.min(gapFor(host) * 2, 5000));
        const wait = Math.min(retryAfterMs(res.headers.get('retry-after')) ?? 2000 * 2 ** attempt, maxWaitMs);
        log(`  ${host}: HTTP ${res.status}; retry ${attempt + 1} of ${retries} in ${Math.round(wait / 1000)} s`);
        await res.body?.cancel().catch(() => {});
        await sleep(wait);
        continue;
      }
      return res;
    }
    throw new NetworkError(host, lastError || 'no answer');
  }

  /** @param {string} url @param {RequestInit & { accept?: string }} [init] */
  async function json(url, init = {}) {
    const res = await raw(url, { accept: 'application/json', ...init });
    if (!res.ok) {
      await res.body?.cancel().catch(() => {});
      throw new HttpError(url, res.status);
    }
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      throw new HttpError(url, res.status);
    }
  }

  /** @param {string} url @param {RequestInit & { accept?: string }} [init] */
  async function buffer(url, init = {}) {
    const res = await raw(url, init);
    if (!res.ok) {
      await res.body?.cancel().catch(() => {});
      throw new HttpError(url, res.status);
    }
    return { bytes: Buffer.from(await res.arrayBuffer()), type: res.headers.get('content-type') ?? '' };
  }

  return { raw, json, buffer, get requests() { return requests; } };
}
