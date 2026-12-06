// What the list shows when nothing is left (CH-38, S12, adapted to LR-S17: the list never follows the
// map view, so the empty cases are a search, a group, a park, or a group inside a park).
import { list as copy } from '../../copy/list';
import { searchIndex } from '../../lib/search';
import type { AnimalGroup } from '../../lib/types';
import { GROUPS } from '../../lib/url';
import { batch } from '@preact/signals';
import type { JSX } from 'preact';
import { clearPark, counts, data, getPark, group, query, region, selectPark, selectedPark, setGroup, setQuery } from '../../state/store';
import { Button } from '../ui';

/** Clears the park, the group and the search. */
function showAll() {
  batch(() => {
    setQuery('');
    setGroup('all');
    clearPark();
  });
}

/** Runs an action, then moves focus to the list heading, since the button that had it goes away. */
const act = (fn: () => void) => () => {
  fn();
  requestAnimationFrame(() => document.getElementById('list-heading')?.focus());
};

export default function EmptyList() {
  const q = query.value.trim();
  const g = group.value;
  const park = selectedPark.value ? getPark(selectedPark.value) : undefined;
  const inScope = counts.value.all; // animals before the group filter

  let title: string;
  let hint: string | null = null;
  let action: JSX.Element;
  let extra: JSX.Element | null = null;

  if (q && inScope === 0) {
    // The search found nothing: suggest a shorter word, the groups, and any park with that name.
    const parks = searchIndex([], data.value?.parks ?? [], q).parks;
    // A park's name found a park, not nothing (walkthrough item 5): say so, and offer the park first.
    title = parks.length ? copy.emptySearchIsPark(q, parks.length) : copy.emptySearch(q);
    hint = parks.length ? null : copy.emptySearchHint;
    const groupRow = (
      <div class="list-empty-row">
        {GROUPS.filter((x) => x !== 'all').map((x) => (
          <Button
            key={x}
            size="sm"
            data-group={x}
            onClick={act(() =>
              batch(() => {
                setQuery('');
                setGroup(x);
              }),
            )}
          >
            {copy.groups[x]}
          </Button>
        ))}
      </div>
    );
    const parkRow = (
      <div class="list-empty-row">
        {parks.map((p) => (
          <Button
            key={p.slug}
            size="sm"
            data-park={p.slug}
            onClick={act(() =>
              batch(() => {
                setQuery('');
                selectPark(p.slug);
              }),
            )}
          >
            {p.name}
          </Button>
        ))}
      </div>
    );
    extra = parks.length ? (
      <>
        {parkRow}
        <p class="list-empty-hint">{copy.emptySearchOrGroup}</p>
        {groupRow}
      </>
    ) : (
      groupRow
    );
    action = (
      <Button variant="primary" onClick={act(showAll)}>
        {copy.showAllOf(region.value.name)}
      </Button>
    );
  } else if (g !== 'all' && inScope > 0) {
    const ag = g as AnimalGroup;
    if (park) {
      title = copy.emptyGroupAtPark(ag, park.name);
      hint = copy.emptyGroupAtParkHint(ag, region.value.name);
      action = (
        <Button variant="primary" onClick={act(clearPark)}>
          {copy.showAllOf(region.value.name)}
        </Button>
      );
    } else {
      title = q ? copy.emptyGroupSearch(ag, q) : copy.emptyGroup(ag, region.value.name);
      action = (
        <Button variant="primary" onClick={act(() => setGroup('all'))}>
          {copy.showAllGroups}
        </Button>
      );
    }
  } else if (park) {
    title = copy.emptyPark(park.name);
    hint = copy.emptyParkHint;
    action = (
      <Button variant="primary" onClick={act(showAll)}>
        {copy.showAllOf(region.value.name)}
      </Button>
    );
  } else {
    title = copy.emptyAll;
    action = (
      <Button variant="primary" onClick={act(showAll)}>
        {copy.showAllOf(region.value.name)}
      </Button>
    );
  }

  return (
    <div class="list-empty" data-empty>
      <h2 class="list-empty-title">{title}</h2>
      {hint && <p class="list-empty-hint">{hint}</p>}
      {extra}
      <div class="list-empty-action">{action}</div>
    </div>
  );
}
