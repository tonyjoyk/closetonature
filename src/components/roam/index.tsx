// Roaming animals: the small part that is in the first view (T13, plan 2.6).
// The engine, the roam world and the frame loop are in RoamLayer.tsx, which comes in by dynamic
// import after the map's first idle. With PUBLIC_ROAMERS=off the import is not in the build at all.
import './roam.css';
import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { roam as copy } from '../../copy/roam';
import { mapHandle, type MapHandle } from '../../state/map';
import { readRoamQuery, roamOn, roamStatus } from '../../state/roam';
import { setAnimalsPaused, ui } from '../../state/store';
import { Button } from '../ui';

/** Longest wait for the map's first idle before the roam chunk is asked for anyway. */
const IDLE_FALLBACK_MS = 4000;

/** "Pause animals", with the map controls (ACC-1, ACC-2, WCAG 2.2.2). The store remembers the choice. */
export function PauseAnimals() {
  if (import.meta.env.PUBLIC_ROAMERS === 'off') return null;
  if (!roamOn.value) return null;
  const paused = ui.value.animalsPaused;
  return (
    <Button
      class="ui-tip on-map roam-pause"
      data-tip={paused ? copy.playTip : copy.pauseTip}
      data-tip-side="left"
      data-paused={paused ? 'true' : 'false'}
      onClick={() => setAnimalsPaused(!paused)}
    >
      {paused ? copy.play : copy.pause}
    </Button>
  );
}

/** Mounts the roam layer once the switch is on, the map is there and it has drawn its first view. */
export function Roamers() {
  const [Layer, setLayer] = useState<ComponentType<{ handle: MapHandle }> | null>(null);
  const on = roamOn.value;
  const handle = mapHandle.value;

  useEffect(() => {
    readRoamQuery(window.location.search);
  }, []);

  useEffect(() => {
    if (import.meta.env.PUBLIC_ROAMERS === 'off') return;
    if (!on || !handle || Layer) return;
    let cancelled = false;
    let timer = 0;
    const load = () => {
      if (cancelled || roamStatus.peek() !== 'idle') return;
      roamStatus.value = 'loading';
      import('./RoamLayer')
        .then((m) => {
          if (!cancelled) setLayer(() => m.default);
        })
        .catch(() => {
          // No roamers. Nothing depends on them (NEV-3, INT-6).
          roamStatus.value = 'failed';
        });
    };
    const start = () => {
      window.clearTimeout(timer);
      handle.map.off('idle', start);
      const idle = (window as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
      if (idle) idle(load, { timeout: 1500 });
      else timer = window.setTimeout(load, 200);
    };
    // The first idle may have passed already, or may never come if a tile fails.
    handle.map.on('idle', start);
    timer = window.setTimeout(start, handle.map.loaded() && !handle.map.isMoving() ? 0 : IDLE_FALLBACK_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      handle.map.off('idle', start);
      if (roamStatus.peek() === 'loading') roamStatus.value = 'idle';
    };
  }, [on, handle, Layer]);

  if (import.meta.env.PUBLIC_ROAMERS === 'off') return null;
  return on && handle && Layer ? <Layer handle={handle} /> : null;
}
