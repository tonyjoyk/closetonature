// The logic of Flag for review without any screen: the payload, the client limit, the post and the
// GitHub fallback (plan 2.7). Kept apart so the form stays small.
import { REASONS, issue } from '../../copy/flag';

export interface FlagPayload {
  animal: string;
  section: string;
  reason: string;
  note: string;
  email: string;
  page: string;
  dataVersion: string;
  sentAt: string;
  /** hidden honeypot: people leave it empty, bots fill it */
  website: string;
}

export type ReasonId = (typeof REASONS)[number]['id'];

export const LIMIT_KEY = 'ctn.flags.sent';
export const LIMIT_COUNT = 5;
export const LIMIT_WINDOW_MS = 60 * 60 * 1000;
export const MAX_NOTE = 1000;

const SECTION_FOR_REASON: Partial<Record<ReasonId, string>> = { map: 'places', photo: 'photo', 'how-to-spot': 'how-to-spot' };

/** The section is given by the caller when it knows it, otherwise it follows from the reason. */
export function sectionFor(reason: ReasonId, given: string): string {
  return given || SECTION_FOR_REASON[reason] || '';
}

export const reasonLabel = (id: ReasonId): string => REASONS.find((r) => r.id === id)?.label ?? id;

export function validEmail(s: string): boolean {
  return s === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

// ---------------------------------------------------------------- client limit

function readTimes(storage: Storage | undefined, now: number): number[] {
  try {
    const raw = JSON.parse(storage?.getItem(LIMIT_KEY) ?? '[]');
    return Array.isArray(raw) ? raw.filter((t): t is number => typeof t === 'number' && now - t < LIMIT_WINDOW_MS) : [];
  } catch {
    return [];
  }
}

function storageOrNone(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined; // storage blocked: there is no limit to keep
  }
}

/** True while this browser has sent fewer than 5 flags in the last hour. */
export function canSend(now = Date.now(), storage: Storage | undefined = storageOrNone()): boolean {
  return readTimes(storage, now).length < LIMIT_COUNT;
}

/** Called only after a flag was sent. */
export function recordSent(now = Date.now(), storage: Storage | undefined = storageOrNone()): void {
  try {
    storage?.setItem(LIMIT_KEY, JSON.stringify([...readTimes(storage, now), now]));
  } catch {
    // storage blocked or full: the limit just does not apply
  }
}

// ---------------------------------------------------------------- the post

/**
 * Posts the flag as text/plain, a "simple" request, so the browser sends no preflight.
 * Resolves only when the endpoint answers with { ok: true }. Anything else throws, so the success
 * screen cannot appear without a real send.
 */
export async function postFlag(endpoint: string, payload: FlagPayload, fetchImpl: typeof fetch = fetch, timeoutMs = 15000): Promise<void> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow',
      signal: ctl.signal,
    });
    if (!res.ok) throw new Error(`Endpoint answered ${res.status}`);
    const data = (await res.json()) as { ok?: unknown };
    if (data?.ok !== true) throw new Error('Endpoint did not confirm the flag');
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------- GitHub fallback

/** Owner and repository come from the site address and the base path, so no name is written in the code. */
export function repoFromSite(site: string | undefined, base: string): { owner: string; repo: string } | null {
  try {
    const host = new URL(site ?? '').hostname;
    const owner = host.endsWith('.github.io') ? host.slice(0, -'.github.io'.length) : '';
    const repo = base.split('/').filter(Boolean)[0] ?? '';
    return owner && repo ? { owner, repo } : null;
  } catch {
    return null;
  }
}

/** A new-issue address with the title and body filled in. The email is never included. */
export function issueUrl(repo: { owner: string; repo: string }, p: Pick<FlagPayload, 'animal' | 'section' | 'reason' | 'note' | 'page' | 'dataVersion'>): string {
  const l = issue.lines;
  const body = [
    `${l.animal}: ${p.animal}`,
    `${l.section}: ${p.section}`,
    `${l.reason}: ${p.reason}`,
    '',
    `${l.note}:`,
    p.note,
    '',
    `${l.page}: ${p.page}`,
    `${l.version}: ${p.dataVersion}`,
    '',
    l.footer,
  ].join('\n');
  const q = new URLSearchParams({ title: issue.title(p.animal || null), body });
  return `${issue.host}/${repo.owner}/${repo.repo}/issues/new?${q.toString()}`;
}
