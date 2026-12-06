// List area (T09): heading with count and scope, the demo line, group chips with counts, the sort
// menu, the "You looked at" row and the tile grid. Screens S02, S03, S04, S11, S12, S13 and the
// 240 px sidebar of S05. The tiles are rendered on the server too, so they paint before any script.
//
// The list follows the selected park, the group and the search, never the map view (LR-S17).
// Focus, tap or hover on a tile sets focusAnimal, which the map uses to show that animal's parks.
import './list.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import { list as copy } from '../../copy/list';
import type { IndexAnimal } from '../../lib/types';
import { GROUPS, animalUrl, url, type Group, type Sort } from '../../lib/url';
import {
  clearPark,
  counts,
  data,
  focusAnimal,
  getAnimal,
  getPark,
  group,
  openAnimal,
  openAnimalBySlug,
  query,
  region,
  selectedPark,
  setGroup,
  setQuery,
  setSort,
  sort,
  userLocation,
} from '../../state/store';
import { locationOther } from '../../state/map';
import { KIND_CHIPS, activeKind, kindCounts, listAnimals, recentAnimals, returnVisit, setKind, startRecent, tiersApart } from '../../state/list';
import { Chip, Menu, Tag, Tile } from '../ui';
import EmptyList from './EmptyList';
import ListLoading from '../states/ListLoading';
import HeaderSearch from './HeaderSearch';

/** How long the pointer must rest on a tile before the map previews it (CH-21). */
const HOVER_REST_MS = 150;

/** A plain click opens the panel in place; a click with a modifier key opens the link as usual. */
function openOnClick(e: MouseEvent, slug: string) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (openAnimalBySlug(slug)) e.preventDefault();
}

/** Runs an action that removes the focused chip, then moves focus to the list heading. */
const thenFocusHeading = (fn: () => void) => () => {
  fn();
  requestAnimationFrame(() => document.getElementById('list-heading')?.focus());
};

const photoOf = (a: IndexAnimal) => (a.photo ? { src: url(a.photo.s480), width: 480, height: 300 } : undefined);

export default function ListPane() {
  const animals = listAnimals.value;
  const apart = tiersApart.value;
  const k = activeKind.value;
  const open = openAnimal.value;
  const compact = open !== null;
  const g = group.value;
  const q = query.value;
  const parkSlug = selectedPark.value;
  const park = parkSlug ? getPark(parkSlug) : undefined;
  const c = counts.value;
  const focused = focusAnimal.value;
  const s = sort.value;
  // While every animal is a draft, the line above the tiles says so once and the tiles carry no tag.
  const allDraft = (data.value?.animals ?? []).every((x) => x.draft);
  const located = typeof userLocation.value === 'object' && userLocation.value !== null;
  const st = region.value;

  const heading = copy.heading(st.name, animals.length, g, park?.name ?? null, q, k);
  // In the default view, the featured animals first, then "More to spot" under its own heading.
  const featured = apart ? animals.filter((a) => a.tier === 'featured') : animals;
  const more = apart ? animals.filter((a) => a.tier === 'more') : [];
  const kinds = g === 'reptiles' || g === 'amphibians' ? KIND_CHIPS[g].filter((x) => (kindCounts.value[x] ?? 0) > 0) : [];

  // ---- the "You looked at" row (browser only)
  useEffect(() => startRecent(), []);
  const recent = returnVisit.value ? recentAnimals.value.map(getAnimal).filter((a): a is IndexAnimal => !!a) : [];

  // ---- screen readers hear the scope line politely when it changes (CH-18)
  const [announce, setAnnounce] = useState('');
  const firstHeading = useRef(true);
  useEffect(() => {
    if (firstHeading.current) {
      firstHeading.current = false;
      return;
    }
    const t = window.setTimeout(() => setAnnounce(heading), 500);
    return () => window.clearTimeout(t);
  }, [heading]);

  // ---- tile to map preview: focus at once, pointer after a short rest (CH-21)
  const hoverTimer = useRef<number | undefined>(undefined);
  const hoverSet = useRef(false);
  const pane = useRef<HTMLElement>(null);
  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);

  const onTileFocus = (slug: string) => {
    window.clearTimeout(hoverTimer.current);
    hoverSet.current = false;
    focusAnimal.value = slug;
  };
  const onTileBlur = (slug: string, e: FocusEvent) => {
    const next = e.relatedTarget as HTMLElement | null;
    if (next?.closest?.('a.tile')) return; // the next tile sets its own
    if (focusAnimal.peek() === slug) focusAnimal.value = null;
  };
  const onTilePointerEnter = (slug: string) => {
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => {
      hoverSet.current = true;
      focusAnimal.value = slug;
    }, HOVER_REST_MS);
  };
  // A hover preview ends as soon as the pointer leaves the tile. If a tile has focus,
  // the map goes back to that tile's parks; otherwise it goes back to the default view.
  const onTilePointerLeave = () => {
    window.clearTimeout(hoverTimer.current);
    if (!hoverSet.current) return;
    hoverSet.current = false;
    const active = document.activeElement as HTMLElement | null;
    focusAnimal.value = active?.matches?.('a.tile') ? active.getAttribute('data-slug') : null;
  };
  // Safety net: leaving the list by any edge also ends a hover preview.
  const onPanePointerLeave = (e: PointerEvent) => {
    window.clearTimeout(hoverTimer.current);
    void e;
    if (hoverSet.current) {
      hoverSet.current = false;
      focusAnimal.value = null;
    }
  };

  const sortItems = (['spot', 'name', 'risk', 'nearest'] as Sort[])
    .filter((x) => x !== 'nearest' || located)
    .map((x) => ({ id: x, label: copy.sorts[x] }));

  const empty = animals.length === 0;

  // The last line (owner, 6 Dec 2026): only the park count on the whole state's list; with a park chosen,
  // how sure we are for that park, in the panel's words. An animal of the coast or the sea with no park says
  // where it lives instead ("Coast"; owner's Goa decision 1).
  const tileMeta = (a: IndexAnimal) => {
    if (parkSlug) {
      const i = (a.parks as readonly string[]).indexOf(parkSlug);
      if (i >= 0) return copy.here[a.park_status[i] ?? 'unconfirmed'];
    }
    if (a.parks.length === 0) return a.place ? copy.placeShort[a.place] : copy.noParkYet;
    return copy.parkCount(a.parks.length);
  };

  const tile = (a: IndexAnimal) => {
    const lightTile = a.tier === 'more';
    const showKind = lightTile && (a.group === 'reptiles' || a.group === 'amphibians');
    return (
      <li key={a.slug} data-tier={a.tier}>
        <Tile
          href={animalUrl(a.slug, st.slug)}
          slug={a.slug}
          name={a.name}
          words={lightTile ? copy.lightWords(showKind ? a.kind : null, a.risk.category, !!a.held?.includes('risk')) : copy.tileWords(a.spot, a.risk.category, !!a.held?.includes('risk'))}
          note={a.venomous ? copy.venomous : undefined}
          meta={tileMeta(a)}
          tag={a.draft && !allDraft ? <Tag>{copy.draft}</Tag> : undefined}
          photo={photoOf(a)}
          noPhotoLabel={copy.noPhoto}
          current={open === a.slug}
          active={focused === a.slug}
          compact={compact}
          onClick={(e) => openOnClick(e, a.slug)}
          onFocus={() => onTileFocus(a.slug)}
          onBlur={(e) => onTileBlur(a.slug, e)}
          onPointerEnter={() => onTilePointerEnter(a.slug)}
          onPointerLeave={onTilePointerLeave}
        />
      </li>
    );
  };

  return (
    <section
      class="list-pane"
      id="animal-list"
      aria-labelledby="list-heading"
      data-area="list"
      data-compact={compact ? 'true' : 'false'}
      ref={pane}
      onPointerLeave={onPanePointerLeave}
    >
      <HeaderSearch />

      {userLocation.value === 'outside' && !compact && !locationOther.value && <p class="list-outside">{copy.outside(st.name)}</p>}

      <div class="list-head">
        <h1 id="list-heading" tabIndex={-1}>
          {heading}
        </h1>
        {(park || q.trim()) && (
          <span class="list-scope">
            {park && (
              <Chip kind="remove" removeLabel={copy.clearPark(park.shortName, st.name)} onClick={thenFocusHeading(clearPark)} data-scope="park">
                {park.shortName}
              </Chip>
            )}
            {q.trim() && (
              <Chip kind="remove" removeLabel={copy.clearSearch(q)} onClick={thenFocusHeading(() => setQuery(''))} data-scope="search">
                {copy.searchChip(q)}
              </Chip>
            )}
          </span>
        )}
      </div>
      {park?.statusNote && !compact && <p class="list-park-note">{park.statusNote}</p>}

      <div class="list-sub">
        {!compact && <p class="demo-line">{copy.demoLine(allDraft)}</p>}
        <span class="list-sort">
          <Menu
            label={copy.sortLabel}
            trigger={compact ? copy.sortsShort[s] : copy.sorts[s]}
            triggerKind="text"
            items={sortItems}
            selectedId={s}
            onSelect={(id) => setSort(id as Sort)}
            align={compact ? 'start' : 'end'}
          />
        </span>
        {compact && g !== 'all' && (
          <Chip kind="remove" removeLabel={copy.clearGroup(copy.groups[g])} onClick={thenFocusHeading(() => setGroup('all'))} data-scope="group">
            {copy.groups[g]}
          </Chip>
        )}
        {compact && k !== 'all' && (
          <Chip kind="remove" removeLabel={copy.clearKind(copy.kinds[k])} onClick={thenFocusHeading(() => setKind('all'))} data-scope="kind">
            {copy.kinds[k]}
          </Chip>
        )}
      </div>

      {!compact && (
        <div class="list-controls list-groups" role="group" aria-label={copy.groupsLabel}>
          {GROUPS.map((x: Group) => (
            <Chip
              key={x}
              pressed={g === x}
              count={x === 'all' ? undefined : c[x]}
              onClick={() => {
                setKind('all');
                setGroup(x);
              }}
              data-group={x}
            >
              {copy.groups[x]}
            </Chip>
          ))}
        </div>
      )}

      {!compact && kinds.length > 1 && (g === 'reptiles' || g === 'amphibians') && (
        <div class="list-controls list-kinds" role="group" aria-label={copy.kindsLabel}>
          <Chip pressed={k === 'all'} onClick={() => setKind('all')} data-kind="all">
            {copy.allKinds(g)}
          </Chip>
          {kinds.map((x) => (
            <Chip key={x} pressed={k === x} count={kindCounts.value[x]} onClick={() => setKind(x)} data-kind={x}>
              {copy.kinds[x]}
            </Chip>
          ))}
        </div>
      )}

      {!compact && recent.length > 0 && (
        <div class="list-recent" role="group" aria-labelledby="list-recent-heading">
          <h2 id="list-recent-heading" class="list-recent-heading">
            {copy.recentHeading}
          </h2>
          <ul class="list-recent-row">
            {recent.map((a) => (
              <li key={a.slug}>
                <Chip
                  kind="link"
                  href={animalUrl(a.slug, st.slug)}
                  photo={a.photo ? url(a.photo.s128) : undefined}
                  onClick={(e: MouseEvent) => openOnClick(e, a.slug)}
                  data-slug={a.slug}
                >
                  {a.name}
                </Chip>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!data.value ? (
        <ListLoading />
      ) : empty ? (
        <EmptyList />
      ) : (
        <>
          <ul class="tiles" data-compact={compact ? 'true' : undefined}>
            {featured.map(tile)}
          </ul>
          {more.length > 0 && (
            <div class="list-more" data-compact={compact ? 'true' : undefined}>
              <h2 id="more-heading" class="list-more-heading">
                {copy.moreHeading} <span class="list-more-count">{copy.moreCount(more.length)}</span>
              </h2>
              {!compact && <p class="list-more-intro">{copy.moreIntro}</p>}
              <ul class="tiles tiles--more" aria-labelledby="more-heading" data-compact={compact ? 'true' : undefined}>
                {more.map(tile)}
              </ul>
            </div>
          )}
        </>
      )}

      <p class="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </section>
  );
}
