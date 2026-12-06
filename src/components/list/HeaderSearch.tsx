// Puts the search box in the page header (CH-2: wordmark, the state menu, search, then "How we score").
// The header is in BaseLayout.astro, outside the island, so the box is rendered into it with a
// portal once the island runs. It uses an element with id "header-search" if the layout has one,
// and otherwise makes one before the header's nav. Without a header (the kit page) it renders in place.
// Search needs script anyway: before it runs, the list works without it.
import { createPortal } from 'preact/compat';
import { useEffect, useState } from 'preact/hooks';
import SearchBox from './SearchBox';

const SLOT_ID = 'header-search';

function findSlot(): HTMLElement | null {
  const existing = document.getElementById(SLOT_ID);
  if (existing) return existing;
  const header = document.querySelector('.site-header');
  if (!header) return null;
  const slot = document.createElement('div');
  slot.id = SLOT_ID;
  slot.className = 'header-search-slot';
  header.insertBefore(slot, header.querySelector(':scope > nav'));
  return slot;
}

export default function HeaderSearch() {
  const [slot, setSlot] = useState<HTMLElement | null | undefined>(undefined);
  useEffect(() => setSlot(findSlot()), []);
  if (slot === undefined) return null; // server and first browser render: nothing, so hydration matches
  if (slot === null) return <SearchBox />;
  return createPortal(<SearchBox />, slot);
}
