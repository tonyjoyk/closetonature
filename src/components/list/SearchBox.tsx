// Header search (T09, CH-3, S11): "Search animals or parks". Typing filters the list (the store's
// query) and opens a drop-down with two groups, Animals and Parks, five each.
//
// Keys (APG combobox with a grouped listbox): Down and Up move through the results, Home and End
// jump, Enter chooses. Esc closes the results, and a second Esc empties the box. Esc is marked as
// handled, so the panel below stays open (plan 2.8). Choosing an animal opens it. Choosing a park
// selects it, as a pin does, and empties the box so the list shows the whole park.
import type { HTMLAttributes } from 'preact';
import { useEffect, useId, useMemo, useRef, useState } from 'preact/hooks';
import { search as copy } from '../../copy/list';
import { highlightParts, searchIndex } from '../../lib/search';
import { data, openAnimalBySlug, query, selectPark, setQuery } from '../../state/store';

type Option = { kind: 'animal' | 'park'; slug: string; name: string; id: string };

function Highlighted({ name, q }: { name: string; q: string }) {
  return (
    <>
      {highlightParts(name, q).map((p, i) => (p.match ? <b key={i}>{p.text}</b> : <span key={i}>{p.text}</span>))}
    </>
  );
}

export default function SearchBox() {
  const q = query.value;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const uid = useId();
  const listId = `${uid}-results`;

  const results = useMemo(() => searchIndex(data.value?.animals ?? [], data.value?.parks ?? [], q), [q, data.value]);
  const options: Option[] = useMemo(
    () => [
      ...results.animals.map((a) => ({ kind: 'animal' as const, slug: a.slug, name: a.name, id: `${uid}-a-${a.slug}` })),
      ...results.parks.map((p) => ({ kind: 'park' as const, slug: p.slug, name: p.name, id: `${uid}-p-${p.slug}` })),
    ],
    [results, uid],
  );
  const showing = open && q.trim() !== '';

  // Close on a click or focus outside the search.
  useEffect(() => {
    if (!showing) return;
    const away = (e: Event) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', away, true);
    document.addEventListener('focusin', away, true);
    return () => {
      document.removeEventListener('pointerdown', away, true);
      document.removeEventListener('focusin', away, true);
    };
  }, [showing]);

  // Keep the active result in view.
  useEffect(() => {
    if (active >= 0) document.getElementById(options[active]?.id ?? '')?.scrollIntoView({ block: 'nearest' });
  }, [active, options]);

  const choose = (o: Option) => {
    setOpen(false);
    setActive(-1);
    if (o.kind === 'animal') {
      openAnimalBySlug(o.slug);
    } else {
      setQuery('');
      selectPark(o.slug);
      input.current?.focus();
    }
  };

  const onInput = (e: Event) => {
    setQuery((e.target as HTMLInputElement).value);
    setOpen(true);
    setActive(-1);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const n = options.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!q.trim()) return;
      e.preventDefault();
      if (!showing) {
        setOpen(true);
        setActive(n ? (e.key === 'ArrowDown' ? 0 : n - 1) : -1);
        return;
      }
      if (n) setActive(e.key === 'ArrowDown' ? (active + 1) % n : (active - 1 + n) % n);
    } else if ((e.key === 'Home' || e.key === 'End') && showing && active >= 0 && n) {
      e.preventDefault();
      setActive(e.key === 'Home' ? 0 : n - 1);
    } else if (e.key === 'Enter') {
      if (!showing) return;
      e.preventDefault();
      if (active >= 0 && options[active]) choose(options[active]);
      // No result chosen: a park name with no animal of that name goes to the park.
      else if (results.animals.length === 0 && results.parks.length > 0) choose(options[0]);
      else setOpen(false);
    } else if (e.key === 'Escape') {
      if (showing) {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        setActive(-1);
      } else if (q) {
        e.preventDefault();
        e.stopPropagation();
        setQuery('');
      }
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  const controls =
    [results.animals.length ? `${uid}-la` : '', results.parks.length ? `${uid}-lp` : ''].filter(Boolean).join(' ') || listId;
  const activeId = showing && active >= 0 ? options[active]?.id : undefined;
  const optionProps = (o: Option): HTMLAttributes<HTMLDivElement> & Record<`data-${string}`, string> => ({
    id: o.id,
    role: 'option',
    'aria-selected': o.id === activeId,
    class: 'search-option',
    'data-kind': o.kind,
    'data-slug': o.slug,
    // Keep focus in the box: choose on click without blurring it first.
    onPointerDown: (e: PointerEvent) => e.preventDefault(),
    onClick: () => choose(o),
  });

  return (
    <div class="header-search" ref={root} role="search">
      <label class="sr-only" for={`${uid}-input`}>
        {copy.label}
      </label>
      <input
        ref={input}
        id={`${uid}-input`}
        class="ui-input header-search-input"
        type="search"
        // Preact's input types only allow role="combobox" with a datalist; this box drives its own list.
        {...({ role: 'combobox' } as Record<string, string>)}
        autocomplete="off"
        spellcheck={false}
        placeholder={copy.placeholder}
        aria-autocomplete="list"
        aria-expanded={showing ? 'true' : 'false'}
        aria-controls={controls}
        aria-activedescendant={activeId}
        value={q}
        onInput={onInput}
        onFocus={() => q.trim() && setOpen(true)}
        onKeyDown={onKeyDown}
      />
      <div class="search-results" id={listId} hidden={!showing}>
        <div class="search-group-label ui-label" id={`${uid}-ga`}>
          {copy.animals}
        </div>
        {results.animals.length === 0 ? (
          <p class="search-none">{copy.noAnimals(q)}</p>
        ) : (
          <div role="listbox" id={`${uid}-la`} aria-labelledby={`${uid}-ga`}>
            {results.animals.map((a) => {
              const o = options.find((x) => x.kind === 'animal' && x.slug === a.slug)!;
              return (
                <div key={o.id} {...optionProps(o)}>
                  <span>
                    <Highlighted name={a.name} q={q} />
                  </span>
                </div>
              );
            })}
          </div>
        )}
        <div class="search-group-label ui-label" id={`${uid}-gp`}>
          {copy.parks}
        </div>
        {results.parks.length === 0 ? (
          <p class="search-none">{copy.noParks(q)}</p>
        ) : (
          <div role="listbox" id={`${uid}-lp`} aria-labelledby={`${uid}-gp`}>
            {results.parks.map((p) => {
              const o = options.find((x) => x.kind === 'park' && x.slug === p.slug)!;
              return (
                <div key={o.id} {...optionProps(o)}>
                  <span>
                    <Highlighted name={p.name} q={q} />
                  </span>
                  <span class="search-option-meta">{copy.parkCount(p.count)}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <p class="sr-only" role="status" aria-live="polite">
        {showing ? copy.resultsStatus(results.animals.length, results.parks.length) : ''}
      </p>
    </div>
  );
}
