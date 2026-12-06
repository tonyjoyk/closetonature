// Map area (T08). Plan 2.5 and 2.8, screens S01 to S05, CH-4 to CH-15, LR-S3 to LR-S5, LR-S14, LR-S15.
//
// The HTML from the server holds the frame: controls, map key button and credit. MapLibre comes in by
// dynamic import (engine.ts) once the island runs, so it is never in the first script chunk.
// Pins, dots and labels are DOM markers: real buttons from src/components/ui, rendered into each
// marker's element through a portal so they follow the store like the rest of the island.
//
// Keyboard (plan 2.8): the parks are one Tab stop. Arrow keys move between parks in rank order,
// Enter or Space chooses one, Esc leaves the map for its controls.
import './map.css';
import { createPortal } from 'preact/compat';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { map as copy } from '../../copy/map';
import { declutter, type DeclutterResult, type LabelWant } from '../../lib/declutter';
import { distanceKm, type LonLat } from '../../lib/geo';
import { zoomShift } from '../../lib/region';
import type { IndexPark } from '../../lib/types';
import { url } from '../../lib/url';
import {
  clearPark,
  data,
  focusAnimal,
  getAnimal,
  getPark,
  openAnimal,
  parkRank,
  region,
  selectPark,
  selectedPark,
  setUi,
  ui,
  userLocation,
} from '../../state/store';
import {
  closeKey,
  dismissLocationCard,
  rankedAt,
  keyAutoOpened,
  keyOpen,
  locating,
  locationNote,
  locationOther,
  mapHandle,
  mapStatus,
  parkCounts,
  readKeySeen,
  requestLocation,
} from '../../state/map';
import { PauseAnimals, Roamers } from '../roam';
import { Button, Dot, IconButton, MapLabel, Pin } from '../ui';
import { LocationCard } from './LocationCard';
import { MapKey } from './MapKey';
import { choosePinAnimals } from './pinPhotos';
import type { Engine, Mark } from './engine';

/** Labels on every pin from this zoom (park zoom), on Kerala's tiles; a state with deeper tiles adds zoomShift. */
const LABEL_ZOOM = 8;

/** Town names show from this zoom (on Kerala's tiles, as above); below it the state view stays calm. */
const TOWN_ZOOM = 7.4;
/** With the key seen on an earlier visit, the location card waits this long (LR-S4). */
const CARD_DELAY_MS = 4000;
const KEY_ID = 'map-key';

/** The words of a neighbour or sea label (copy/map.ts); an id with no words shows nothing. */
const placeName = (id: string): string => (copy.places as Record<string, string>)[id] ?? '';

interface ParkMarks {
  pin: Mark;
  dot: Mark;
}

const located = (v: typeof userLocation.value): v is LonLat => typeof v === 'object' && v !== null;

/** Fly time from the token; 0 under reduced motion (DESIGN.md 2.5). */
function motionMs(): number {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 0;
  const v = getComputedStyle(document.documentElement).getPropertyValue('--motion-fly').trim();
  const n = parseFloat(v);
  return Number.isFinite(n) ? (v.endsWith('ms') ? n : n * 1000) : 400;
}

let measureCtx: CanvasRenderingContext2D | null = null;
function textWidth(text: string, font: string): number {
  measureCtx ??= document.createElement('canvas').getContext('2d');
  if (!measureCtx) return text.length * 7.5;
  measureCtx.font = font;
  return measureCtx.measureText(text).width;
}

function relativeBox(el: Element | null, origin: DOMRect) {
  if (!el || !(el as HTMLElement).offsetParent) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0) return null;
  return { x0: r.left - origin.left - 4, y0: r.top - origin.top - 4, x1: r.right - origin.left + 4, y1: r.bottom - origin.top + 4 };
}

export default function MapPane() {
  const pane = useRef<HTMLDivElement>(null);
  const canvasBox = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const corner = useRef<HTMLDivElement>(null);
  const zoomIn = useRef<HTMLButtonElement>(null);
  const keyButton = useRef<HTMLButtonElement>(null);
  const engineRef = useRef<Engine | null>(null);

  const [marks, setMarks] = useState<Record<string, ParkMarks> | null>(null);
  const [placeMarks, setPlaceMarks] = useState<Record<string, Mark> | null>(null);
  const [youMark, setYouMark] = useState<Mark | null>(null);
  const [layout, setLayout] = useState<DeclutterResult | null>(null);
  const [zoom, setZoom] = useState(0);
  const [zoomLimits, setZoomLimits] = useState<[number, number]>([0, 0]);
  const [hover, setHover] = useState<string | null>(null);
  const [focusPark, setFocusPark] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);

  const status = mapStatus.value;
  const index = data.value;
  const parks = index?.parks ?? [];
  const towns = index?.towns ?? [];
  const rank = parkRank.value;
  const selected = selectedPark.value;
  const open = openAnimal.value;
  const focus = focusAnimal.value;
  const counts = parkCounts.value;
  const ranked = rankedAt.value;
  const loc = userLocation.value;
  const here = located(loc) ? loc : null;
  const u = ui.value;
  const st = region.value;
  const shift = zoomShift(st);
  const placeLabels = st.labels;

  // The animal whose parks get the dashed ring: the open one, else the one under focus (LR-S15).
  const ringAnimal = open ? getAnimal(open) : focus ? getAnimal(focus) : undefined;
  const ringParks = new Set<string>(ringAnimal?.parks ?? []);
  const openParks = new Set<string>(open ? (getAnimal(open)?.parks ?? []) : []);

  /** Map rank: the store's rank, with the parks of the animal under focus moved up (they carry rings). */
  const order = useCallback((): string[] => {
    const r = parkRank.peek();
    const f = focusAnimal.peek();
    if (!f || openAnimal.peek()) return r;
    const fp = new Set<string>(getAnimal(f)?.parks ?? []);
    return [...r.filter((s) => fp.has(s)), ...r.filter((s) => !fp.has(s))];
  }, []);

  const kmTo = (p: IndexPark) => (here ? distanceKm(here, p) : null);
  const labelText = (p: IndexPark, want: LabelWant) => {
    const name = selectedPark.peek() === p.slug ? p.name : p.shortName;
    return want === 'force' ? copy.parkLabel(name, kmTo(p)) : name;
  };
  const labelWant = (slug: string, z: number): LabelWant => {
    if (slug === selectedPark.peek() || slug === focusPark || slug === hover) return 'force';
    if (ringParks.has(slug)) return 'auto';
    // At park zoom every pin is named (CH-10); dots only when asked.
    return z >= LABEL_ZOOM + shift ? 'pin' : 'none';
  };

  // ---------------------------------------------------------------- layout (declutter)
  const relayout = useCallback(() => {
    const engine = engineRef.current;
    const el = pane.current;
    if (!engine || !el || !index) return;
    const rect = el.getBoundingClientRect();
    const z = engine.zoom();
    const font = getComputedStyle(el).fontFamily;
    const parkFont = `600 13px ${font}`;
    const bySlug = new Map<string, IndexPark>(index.parks.map((p) => [p.slug, p]));
    const input = order()
      .map((slug) => bySlug.get(slug))
      .filter((p): p is IndexPark => !!p)
      .map((p) => {
        const pt = engine.project(p);
        const want = labelWant(p.slug, z);
        return {
          slug: p.slug,
          x: pt.x,
          y: pt.y,
          dotOnly: openParks.size > 0 && !openParks.has(p.slug),
          label: want,
          labelWidth: want === 'none' ? 0 : textWidth(labelText(p, want), parkFont) + 24,
        };
      });
    const placeFont = `italic 500 13px ${font}`;
    const townFont = `600 13px ${font}`;
    const places = [
      ...placeLabels.map((pl) => ({ id: pl.id, ...engine.project(pl), width: textWidth(placeName(pl.id), placeFont) + 8 })),
      ...(z >= TOWN_ZOOM + shift ? index.towns.map((t) => ({ id: t.slug, ...engine.project(t), width: textWidth(t.name, townFont) + 8 })) : []),
    ];
    // Each control is its own box: the group's box is mostly empty map, and cost Periyar its pin (review F5).
    const controlEls = controls.current ? [...controls.current.children] : [];
    const obstacles = [...controlEls.map((c) => relativeBox(c, rect)), relativeBox(corner.current, rect)].filter((b): b is NonNullable<typeof b> => !!b);
    setLayout(declutter({ parks: input, width: rect.width, height: rect.height, obstacles, places }));
    setZoom(z);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, order, focusPark, hover, here?.lon, here?.lat, open, focus, selected]);

  const relayoutRef = useRef(relayout);
  relayoutRef.current = relayout;

  // ---------------------------------------------------------------- load MapLibre (after the island runs)
  useEffect(() => {
    if (!index || !canvasBox.current) return;
    let cancelled = false;
    let ro: ResizeObserver | null = null;
    const box = canvasBox.current;
    import('./engine')
      .then(({ createEngine, zoomLimits }) =>
        createEngine(box, { motionMs, region: region.peek() }).then((engine) => {
          if (cancelled) {
            engine.destroy();
            return;
          }
          engineRef.current = engine;
          setZoomLimits(zoomLimits(region.peek()));
          const pm: Record<string, ParkMarks> = {};
          for (const p of index.parks) {
            pm[p.slug] = {
              pin: engine.addMark(p, 'bottom', [0, 4], 'map-mark map-mark--pin'),
              dot: engine.addMark(p, 'center', [0, 0], 'map-mark map-mark--dot'),
            };
          }
          const pl: Record<string, Mark> = {};
          for (const p of region.peek().labels) pl[p.id] = engine.addMark(p, 'center', [0, 0], 'map-mark map-mark--place');
          for (const t of index.towns) pl[t.slug] = engine.addMark(t, 'center', [0, 0], 'map-mark map-mark--place');
          setMarks(pm);
          setPlaceMarks(pl);
          engine.map.on('moveend', () => relayoutRef.current());
          engine.map.on('zoomend', () => relayoutRef.current());
          // Any click on the map closes the key (CH-7).
          engine.map.getContainer().addEventListener('pointerdown', () => closeKey());
          ro = new ResizeObserver(() => {
            engine.resize();
            relayoutRef.current();
          });
          ro.observe(box);
          mapHandle.value = {
            map: engine.map,
            roamLayer: engine.roamLayer,
            obstacles: () => {
              const root = pane.current;
              if (!root) return [];
              const sel = '.ui-pin, .ui-dot, .ui-maplabel, .map-controls, .map-corner, .map-card:not([hidden])';
              return [...root.querySelectorAll(sel)].map((n) => n.getBoundingClientRect());
            },
          };
          mapStatus.value = 'ready';
          // First view: the open animal's parks, else the chosen park, else the whole state.
          const a = openAnimal.peek() ? getAnimal(openAnimal.peek()!) : undefined;
          const sp = selectedPark.peek() ? getPark(selectedPark.peek()!) : undefined;
          if (a) engine.fitParks(a.parks.map(getPark).filter((p): p is IndexPark => !!p), false);
          else if (sp) engine.showPark(sp, false);
          relayoutRef.current();
        }),
      )
      .catch(() => {
        if (!cancelled) mapStatus.value = 'failed';
      });
    return () => {
      cancelled = true;
      ro?.disconnect();
      mapHandle.value = null;
      engineRef.current?.destroy();
      engineRef.current = null;
    };
  }, [index]);

  // Lay out again whenever what is ranked, ringed, chosen or labelled changes.
  useEffect(() => {
    relayout();
  }, [relayout, rank, counts, status]);

  // ---------------------------------------------------------------- camera follows the store
  const lastSelected = useRef(selected);
  useEffect(() => {
    const prev = lastSelected.current;
    lastSelected.current = selected;
    const engine = engineRef.current;
    if (!engine || !selected || selected === prev) return;
    const p = getPark(selected);
    if (p) engine.showPark(p, true);
  }, [selected, status]);

  // Opening an animal fits the map to its parks (LR-S15); closing goes back to the view before.
  const lastOpen = useRef(open);
  const viewBefore = useRef<{ center: [number, number]; zoom: number } | null>(null);
  useEffect(() => {
    const prev = lastOpen.current;
    lastOpen.current = open;
    const engine = engineRef.current;
    if (!engine || open === prev) return;
    engine.resize(); // the pane has just changed width
    if (open) {
      if (!prev) {
        const c = engine.map.getCenter();
        viewBefore.current = { center: [c.lng, c.lat], zoom: engine.map.getZoom() };
      }
      const a = getAnimal(open);
      if (a) engine.fitParks(a.parks.map(getPark).filter((p): p is IndexPark => !!p), true);
    } else if (viewBefore.current) {
      const v = viewBefore.current;
      viewBefore.current = null;
      engine.map.easeTo({ center: v.center, zoom: v.zoom, duration: motionMs() });
    }
  }, [open]);

  // ---------------------------------------------------------------- the visitor's place
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !here) return;
    const m = engine.addMark(here, 'center', [0, 0], 'map-mark map-mark--you');
    setYouMark(m);
    return () => {
      m.remove();
      setYouMark(null);
    };
  }, [here?.lon, here?.lat, status]);

  // ---------------------------------------------------------------- first visit: key, then location card
  const keyStarted = useRef(false);
  useEffect(() => {
    if (status !== 'ready' || keyStarted.current) return;
    // A visit that starts on an animal's page waits until the panel closes (CH-4).
    if (open) return;
    keyStarted.current = true;
    if (readKeySeen()) setUi({ keySeen: true });
    else {
      keyAutoOpened.value = true;
      keyOpen.value = true;
    }
  }, [status, open]);

  useEffect(() => {
    if (status !== 'ready' || open || u.locationCard !== 'waiting' || keyOpen.value || !u.keySeen) return;
    // One location ask per visit (walkthrough item 2): on a first visit the key asked already, with its
    // "Use my location" button, so no second card follows it.
    if (keyAutoOpened.peek()) {
      setUi({ locationCard: 'done' });
      return;
    }
    const t = window.setTimeout(() => setUi({ locationCard: 'shown' }), CARD_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [status, open, u.locationCard, u.keySeen, keyOpen.value]);

  // The key gives way (walkthrough item 2): it closes when a panel opens, and on the first click in the list.
  useEffect(() => {
    if (open) closeKey();
  }, [open]);
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if ((e.target as Element | null)?.closest?.('[data-area="list"]')) closeKey();
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, []);

  // ---------------------------------------------------------------- keyboard: one Tab stop, arrows inside
  const visibleOrder = layout ? order().filter((s) => layout.parks[s] && layout.parks[s].mode !== 'hidden') : [];
  const tabStop = active && visibleOrder.includes(active) ? active : (visibleOrder[0] ?? null);

  const buttonFor = (slug: string) => canvasBox.current?.querySelector<HTMLButtonElement>(`[data-park="${slug}"]`) ?? null;

  const onKeyDown = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    const slug = t.getAttribute?.('data-park');
    if (e.key === 'Escape') {
      if (!slug) return;
      e.preventDefault();
      zoomIn.current?.focus();
      return;
    }
    if (!slug) return;
    const i = visibleOrder.indexOf(slug);
    let next = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = Math.min(visibleOrder.length - 1, i + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = Math.max(0, i - 1);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = visibleOrder.length - 1;
    else return;
    e.preventDefault();
    e.stopPropagation(); // MapLibre must not pan
    const to = visibleOrder[next];
    if (to) {
      setActive(to);
      buttonFor(to)?.focus();
    }
  };

  const onFocusIn = (e: FocusEvent) => {
    const slug = (e.target as HTMLElement).getAttribute?.('data-park');
    if (slug) {
      setActive(slug);
      setFocusPark(slug);
    }
  };
  const onFocusOut = (e: FocusEvent) => {
    const next = e.relatedTarget as HTMLElement | null;
    if (next?.getAttribute?.('data-park')) return;
    const from = e.target as HTMLElement;
    // A button that turns from pin to dot is removed while in focus; keep the park.
    window.setTimeout(() => {
      if (!from.isConnected && document.activeElement === document.body) return;
      setFocusPark(null);
    }, 0);
  };

  // Keep keyboard focus on the same park when its mark changes between pin and dot.
  useLayoutEffect(() => {
    if (!focusPark || document.activeElement !== document.body) return;
    buttonFor(focusPark)?.focus();
  }, [layout, focusPark]);

  // ---------------------------------------------------------------- z order: dots above pins; chosen on top
  useLayoutEffect(() => {
    if (!marks || !layout) return;
    const r = order();
    r.forEach((slug, i) => {
      const m = marks[slug];
      if (!m) return;
      const top = slug === selected || slug === focusPark || slug === hover;
      m.pin.el.style.zIndex = String(top ? 400 : 100 + (r.length - i));
      m.dot.el.style.zIndex = String(top ? 401 : 200 + (r.length - i));
    });
  }, [marks, layout, selected, focusPark, hover]);

  // ---------------------------------------------------------------- actions
  const choosePark = (slug: string) => {
    closeKey();
    if (selectedPark.peek() === slug) clearPark();
    else selectPark(slug);
  };
  const engine = engineRef.current;
  const ready = status === 'ready' && !!engine;
  const atMax = ready && zoom >= zoomLimits[1] - 0.01;
  const atMin = ready && zoom <= zoomLimits[0] + 0.01;
  const showAll = () => engineRef.current?.fitState(motionMs() > 0);

  const locationState: 'unknown' | 'here' | 'denied' | 'outside' = here ? 'here' : loc === 'denied' ? 'denied' : loc === 'outside' ? 'outside' : 'unknown';
  const noParksInView = ready && layout !== null && visibleOrder.length === 0;

  // ---------------------------------------------------------------- marks
  // G7: the photo pins, in the map's rank order, each take their easiest animal whose photo no pin before
  // them has taken (choosePinAnimals). Worked out without the open or focused animal, so hovering a tile
  // changes only the ringed pins.
  const pinAnimals = useMemo(
    () => choosePinAnimals(rank.filter((slug) => layout?.parks[slug]?.mode === 'pin'), ranked),
    [rank, layout, ranked],
  );

  const renderPark = (p: IndexPark) => {
    const m = marks?.[p.slug];
    const place = layout?.parks[p.slug];
    if (!m || !place || place.mode === 'hidden') return null;
    const count = counts.get(p.slug) ?? 0;
    const km = kmTo(p);
    const name = copy.parkName(p.name, count, km);
    const ring = ringParks.has(p.slug);
    const isSelected = selected === p.slug;
    const faded = !isSelected && ((ringAnimal && !ring) || count === 0);
    const state = isSelected ? 'selected' : faded ? 'faded' : 'normal';
    const want = labelWant(p.slug, zoom);
    const label = place.label ? (
      <span class="map-label" data-side={place.label} aria-hidden="true">
        <MapLabel kind="park" selected={isSelected}>
          {labelText(p, want)}
        </MapLabel>
      </span>
    ) : null;
    const common = {
      name,
      state: state as 'selected' | 'faded' | 'normal',
      ring,
      tabIndex: tabStop === p.slug ? 0 : -1,
      'data-park': p.slug,
      onClick: () => choosePark(p.slug),
      onPointerEnter: () => setHover(p.slug),
      onPointerLeave: () => setHover((h) => (h === p.slug ? null : h)),
    };
    if (place.mode === 'pin') {
      // The photo is the open or focused animal on its own parks (CH-8), else this pin's animal from
      // choosePinAnimals: the easiest here whose photo no higher-ranked pin shows.
      const animal = ring && ringAnimal ? ringAnimal : (pinAnimals.get(p.slug) ?? ranked.get(p.slug)?.[0]);
      const photo = animal?.photo ? url(animal.photo.s128) : undefined;
      return createPortal(
        <>
          <Pin {...common} count={count} photo={photo} />
          {label}
        </>,
        m.pin.el,
      );
    }
    return createPortal(
      <>
        <Dot {...common} />
        {label}
      </>,
      m.dot.el,
    );
  };

  const shownPlaces = new Set(layout?.places ?? []);

  return (
    <div class="map-pane" role="region" aria-label={copy.region(st.name)} data-area="map" data-state={status} id="map" ref={pane}>
      {ready && u.locationCard === 'shown' && (
        <LocationCard
          state={st.name}
          note={locationNote.value}
          other={locationOther.value}
          locating={locating.value}
          onUse={() => void requestLocation()}
          onDismiss={dismissLocationCard}
        />
      )}

      <div
        class="map-canvas"
        ref={canvasBox}
        role="group"
        aria-label={copy.group}
        aria-describedby="map-hint"
        onKeyDown={onKeyDown}
        onFocusIn={onFocusIn}
        onFocusOut={onFocusOut}
      />
      <p id="map-hint" class="sr-only">
        {copy.groupHint}
      </p>

      {marks && parks.map(renderPark)}
      {placeMarks &&
        placeLabels.map((pl) =>
          createPortal(shownPlaces.has(pl.id) ? <MapLabel kind={pl.kind}>{placeName(pl.id)}</MapLabel> : null, placeMarks[pl.id].el),
        )}
      {placeMarks &&
        towns.map((t) => createPortal(shownPlaces.has(t.slug) ? <MapLabel kind="town">{t.name}</MapLabel> : null, placeMarks[t.slug].el))}
      {youMark &&
        createPortal(
          <span class="map-you">
            <span class="map-you-dot" aria-hidden="true" />
            <MapLabel kind="town">{copy.you}</MapLabel>
          </span>,
          youMark.el,
        )}

      {noParksInView && (
        <div class="map-card map-empty" role="status">
          <p>{copy.empty.text}</p>
          <Button size="sm" variant="primary" onClick={showAll}>
            {copy.empty.action(st.name)}
          </Button>
        </div>
      )}

      {/* The roaming animals (T13): loads after the map's first idle and draws into the map's roam layer. */}
      <Roamers />

      {status === 'loading' && <p class="map-status">{copy.loading}</p>}
      {status === 'failed' && (
        <p class="map-status map-status--failed" role="status">
          {copy.failed}
        </p>
      )}

      {status !== 'failed' && (
        <div class="map-controls" ref={controls}>
          <IconButton
            label={copy.controls.zoomIn}
            shape="square"
            tipSide="left"
            onMap
            buttonRef={zoomIn}
            aria-disabled={!ready || atMax ? 'true' : undefined}
            onClick={() => ready && !atMax && engineRef.current?.zoomBy(1, motionMs() > 0)}
          >
            +
          </IconButton>
          <IconButton
            label={copy.controls.zoomOut}
            shape="square"
            tipSide="left"
            onMap
            aria-disabled={!ready || atMin ? 'true' : undefined}
            onClick={() => ready && !atMin && engineRef.current?.zoomBy(-1, motionMs() > 0)}
          >
            −
          </IconButton>
          <Button
            class="ui-tip on-map map-all"
            data-tip={copy.controls.allOfTip(st.name)}
            data-tip-side="left"
            aria-disabled={!ready ? 'true' : undefined}
            onClick={() => ready && showAll()}
          >
            {copy.controls.allOf(st.name)}
          </Button>
          {/* "Pause animals" (T13), only while the roaming animals are switched on. Last, so the parks
              stay one Tab stop right before "Zoom in" and Esc from a park still lands beside them. */}
          <PauseAnimals />
        </div>
      )}

      <div class="map-corner" ref={corner}>
        {status !== 'failed' && (
          <Button
            size="sm"
            class="on-map map-key-button"
            buttonRef={keyButton}
            aria-expanded={keyOpen.value ? 'true' : 'false'}
            aria-controls={KEY_ID}
            onClick={() => {
              if (keyOpen.peek()) closeKey();
              else keyOpen.value = true;
            }}
          >
            {copy.key.button}
          </Button>
        )}
        {/* After its button, so Tab goes from the button into the open key. */}
        {status !== 'failed' && (
          <MapKey
            id={KEY_ID}
            open={keyOpen.value}
            location={locationState}
            other={locationOther.value}
            locating={locating.value}
            onUseLocation={() => {
              void requestLocation();
            }}
            onClose={() => {
              // Focus goes back to the key's button when it was inside the key (Got it, Esc).
              const inside = document.activeElement?.closest('#' + KEY_ID);
              closeKey();
              if (inside) keyButton.current?.focus();
            }}
          />
        )}
        <p class="map-credit">
          {copy.credit.text}{' '}
          <a href={url('sources/')} aria-label={copy.credit.linkName}>
            {copy.credit.link}
          </a>
        </p>
      </div>
    </div>
  );
}

