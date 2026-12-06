// The roam layer (T13). Comes in by dynamic import after the map's first idle (index.tsx), so the
// engine and the roam world are never in the first view. It starts the runtime on the map's roam
// layer and renders one real button per roamer (INT-2, INT-5, ACC-5), reached by the arrow keys
// inside the map group, after the parks (plan 2.8, LR-S3). The canvas itself is hidden from screen readers.
import './roam.css';
import { createPortal } from 'preact/compat';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { roam as copy } from '../../copy/roam';
import { keyOpen, parkCounts, type MapHandle } from '../../state/map';
import { roamMonth, roamStatus } from '../../state/roam';
import { data, focusAnimal, group, openAnimal, openAnimalBySlug, parkRank, selectedPark, ui } from '../../state/store';
import { RoamRuntime, type ProxyInfo } from './runtime';

const HINT_ID = 'roam-hint';
/** The name tag stays this far inside the map's edge (ACC-8). */
const TAG_INSET = 8;

export default function RoamLayer({ handle }: { handle: MapHandle }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [list, setList] = useState<ProxyInfo[]>([]);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const runtime = useRef<RoamRuntime | null>(null);
  // One ref callback per roamer, kept between renders, so a button is handed to the runtime once.
  const refs = useRef(new Map<string, (el: HTMLElement | null) => void>());
  const refFor = (id: string) => {
    let fn = refs.current.get(id);
    if (!fn) {
      fn = (el) => {
        runtime.current?.setProxy(id, el);
        if (!el) refs.current.delete(id);
      };
      refs.current.set(id, fn);
    }
    return fn;
  };

  // ---------------------------------------------------------------- start and stop
  useEffect(() => {
    const container = handle.map.getContainer();
    // The buttons sit in the map's own element, after the markers that are there now: inside the map
    // group, above the tiles, and below every pin, dot and label (BUD-8; see roam.css for the order).
    const wrap = document.createElement('div');
    wrap.className = 'roam-proxies';
    (handle.roamLayer.parentElement ?? container).appendChild(wrap);
    let rt: RoamRuntime | null = null;
    try {
      rt = new RoamRuntime(handle, setList);
    } catch {
      roamStatus.value = 'failed';
      wrap.remove();
      return;
    }
    runtime.current = rt;
    setHost(wrap);
    roamStatus.value = 'ready';

    const describedBy = container.getAttribute('aria-describedby');
    container.setAttribute('aria-describedby', [describedBy, HINT_ID].filter(Boolean).join(' '));

    // ---- arrow keys: parks in rank order, then roamers (plan 2.8). MapPane moves between parks and
    // stops at the last one. This listener is added after MapPane's, so it runs second: if the key
    // left focus on the same park, that park was the last and the first roamer is next.
    const buttons = () => [...wrap.querySelectorAll<HTMLButtonElement>('button[data-roamer]')];
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (!t?.getAttribute) return;
      const forward = e.key === 'ArrowRight' || e.key === 'ArrowDown';
      const back = e.key === 'ArrowLeft' || e.key === 'ArrowUp';
      if (t.hasAttribute('data-park')) {
        if ((forward || e.key === 'End') && document.activeElement === t) {
          const all = buttons();
          const to = e.key === 'End' ? all[all.length - 1] : all[0];
          if (to) {
            e.preventDefault();
            to.focus();
          }
        }
        return;
      }
      if (!t.hasAttribute('data-roamer')) return;
      const all = buttons();
      const i = all.indexOf(t as HTMLButtonElement);
      const lastPark = () => container.querySelector<HTMLButtonElement>('button[data-park][tabindex="0"]');
      let to: HTMLElement | null | undefined;
      if (forward) to = all[Math.min(all.length - 1, i + 1)];
      else if (back) to = i > 0 ? all[i - 1] : lastPark();
      else if (e.key === 'End') to = all[all.length - 1];
      else if (e.key === 'Home') to = lastPark();
      else if (e.key === 'Escape') to = document.querySelector<HTMLElement>('.map-controls button');
      else return;
      e.preventDefault(); // Esc: leaves the map group and closes nothing else
      e.stopPropagation(); // the map must not pan
      to?.focus();
    };
    container.addEventListener('keydown', onKey);

    return () => {
      container.removeEventListener('keydown', onKey);
      if (describedBy) container.setAttribute('aria-describedby', describedBy);
      else container.removeAttribute('aria-describedby');
      runtime.current = null;
      rt?.destroy();
      wrap.remove();
      setHost(null);
      roamStatus.value = 'idle';
    };
  }, [handle]);

  // ---------------------------------------------------------------- the store, every render
  const index = data.value;
  const inputs = {
    parks: index?.parks ?? [],
    animals: index?.animals ?? [],
    rank: parkRank.value,
    group: group.value,
    openAnimal: openAnimal.value,
    focusAnimal: focusAnimal.value,
    selectedPark: selectedPark.value,
    counts: parkCounts.value,
    paused: ui.value.animalsPaused,
    month: roamMonth.value,
    cards: `${keyOpen.value ? 'key' : ''}|${ui.value.locationCard}`,
  };
  useEffect(() => {
    if (index) runtime.current?.setInputs(inputs);
  });

  // A roamer that has gone cannot keep the pointer or the focus.
  const ids = new Set(list.map((p) => p.id));
  const focus = focusId && ids.has(focusId) ? focusId : null;
  const hover = hoverId && ids.has(hoverId) ? hoverId : null;
  useEffect(() => {
    runtime.current?.setHot(focus, hover);
  }, [focus, hover]);

  // Keep the open name tag inside the map (ACC-8). Measured before the browser paints, so a tag near the
  // map's edge never shows for a frame half outside it (G7: Goa's Mhadei squirrel stands near the edge).
  const shown = focus ?? hover;
  useLayoutEffect(() => {
    if (!shown || !host) return;
    const tag = host.querySelector<HTMLElement>(`button[data-roamer="${shown}"] .roam-tag`);
    if (!tag) return;
    const box = handle.map.getContainer().getBoundingClientRect();
    const fit = () => {
      const now = parseFloat(tag.style.getPropertyValue('--roam-tag-shift')) || 0;
      const r = tag.getBoundingClientRect();
      // where the tag would be with no shift
      const left = r.left - now;
      const right = r.right - now;
      const shift = Math.round(Math.max(0, box.left + TAG_INSET - left) - Math.max(0, right - (box.right - TAG_INSET)));
      if (shift !== now) tag.style.setProperty('--roam-tag-shift', `${shift}px`);
      return r;
    };
    tag.style.setProperty('--roam-tag-shift', '0px');
    const r = fit();
    // Below the animal when there is no room above it.
    tag.dataset.side = r.top < box.top + TAG_INSET ? 'below' : 'above';
    // The animal takes up to 0.8 s to come to rest (INT-3): keep the tag inside while it does.
    let raf = 0;
    const until = performance.now() + 1200;
    const follow = () => {
      fit();
      raf = performance.now() < until ? requestAnimationFrame(follow) : 0;
    };
    raf = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(raf);
  }, [shown, host, handle]);

  if (!host) return null;
  // With no park to hold the map group's one Tab stop, the first roamer holds it.
  const noParkStop = list.length > 0 && !handle.map.getContainer().querySelector('button[data-park]');
  return createPortal(
    <>
      <p id={HINT_ID} class="sr-only">
        {copy.hint}
      </p>
      {list.map((p, i) => (
        <button
          key={p.id}
          type="button"
          class="roam-proxy on-map"
          data-roamer={p.id}
          data-animal={p.slug}
          data-at={p.park}
          data-open={shown === p.id ? 'true' : undefined}
          tabIndex={noParkStop && i === 0 ? 0 : -1}
          style={{ width: `${p.w}px`, height: `${p.h}px` }}
          ref={refFor(p.id)}
          onClick={() => openAnimalBySlug(p.slug)}
          onFocus={() => setFocusId(p.id)}
          onBlur={() => setFocusId((f) => (f === p.id ? null : f))}
          onPointerEnter={() => setHoverId(p.id)}
          onPointerLeave={() => setHoverId((h) => (h === p.id ? null : h))}
        >
          <span class="roam-tag">
            <span class="roam-tag-name">{copy.animal(p.animal)}</span> <span class="roam-tag-park">{copy.atPark(p.parkName)}</span>
          </span>
        </button>
      ))}
    </>,
    host,
  );
}
