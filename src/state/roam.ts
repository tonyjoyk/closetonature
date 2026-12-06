// Roam slice (T13; plan 2.6 and 2.8: new state goes in a slice file beside the store).
// The pause choice itself lives in the store (ui.animalsPaused, PAUSED_KEY). This file holds the
// switch and the small things the first view needs before the roam chunk loads.
import { computed, signal } from '@preact/signals';
import { region } from './region';

export type RoamSetting = 'on' | 'query' | 'off';

/**
 * The build-time switch PUBLIC_ROAMERS (plan 2.6).
 *   on     roamers run for every visitor (owner's decision P3: A), unless the link has ?animals=off
 *   query  roamers run only when the link has ?animals=on
 *   off    no roamers and no roam chunk in the build
 * Not set: 'on'.
 */
export function roamSetting(): RoamSetting {
  const v = import.meta.env.PUBLIC_ROAMERS;
  return v === 'off' || v === 'query' ? v : 'on';
}

/** True when roamers run on this page. Starts from the build switch so the server HTML matches. */
export const roamOn = signal<boolean>(roamSetting() === 'on');

/**
 * True when roamers run on this state's map: the switch is on and the state has its land masks. A state
 * without them (Goa until G7) shows no animals and no "Pause animals" control.
 */
export const roamHere = computed<boolean>(() => roamOn.value && region.value.roam);

/**
 * Month the roam world should believe it is (1 to 12), or null for today's.
 * For demos only: ?month=7 shows the purple frog, which roams from June to September.
 */
export const roamMonth = signal<number | null>(null);

/** The roam chunk: not asked for yet, loading, running, or failed (the site works without it). */
export const roamStatus = signal<'idle' | 'loading' | 'ready' | 'failed'>('idle');

const SWITCH_KEY = 'ctn.animals.switch';
const MONTH_KEY = 'ctn.animals.month';

/**
 * A value from the link, remembered for this tab. The store rewrites the link when a park or a filter
 * is chosen and keeps only its own parameters, so without this a reload would lose ?animals=on.
 */
function sticky(q: URLSearchParams, name: string, key: string): string | null {
  const v = q.get(name);
  try {
    if (v !== null) window.sessionStorage.setItem(key, v);
    return v ?? window.sessionStorage.getItem(key);
  } catch {
    return v; // storage blocked: the value lasts until the next reload
  }
}

/**
 * Reads ?animals=on|off and ?month=1..12 from the link. Browser only, once the island runs.
 * Both last for the tab. ?month=now goes back to today's month.
 */
export function readRoamQuery(search: string): void {
  const q = new URLSearchParams(search);
  const setting = roamSetting();
  const animals = sticky(q, 'animals', SWITCH_KEY);
  if (setting === 'off') roamOn.value = false;
  else if (animals === 'on') roamOn.value = true;
  else if (animals === 'off') roamOn.value = false;
  else roamOn.value = setting === 'on';
  const m = Number(sticky(q, 'month', MONTH_KEY));
  roamMonth.value = Number.isInteger(m) && m >= 1 && m <= 12 ? m : null;
}
