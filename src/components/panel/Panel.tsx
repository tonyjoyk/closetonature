// Animal panel placeholder (T02). Shows the open animal's name so a shared link reads before any
// script runs. T10 replaces it with every section, popovers and the menu.
import { useEffect, useRef } from 'preact/hooks';
import { placeholders, site } from '../../copy/site';
import { closePanel, getAnimal, openAnimal } from '../../state/store';

export default function Panel() {
  const slug = openAnimal.value;
  const animal = slug ? getAnimal(slug) : undefined;
  const heading = useRef<HTMLHeadingElement>(null);

  // Opening a panel moves focus to the animal's name (plan 2.8).
  useEffect(() => {
    if (slug && document.activeElement && document.activeElement !== document.body) heading.current?.focus();
  }, [slug]);

  if (!animal) return null;
  return (
    <section class="panel" aria-label={placeholders.panel} data-area="panel">
      <button type="button" class="panel-close" onClick={() => closePanel()}>
        {placeholders.close}
      </button>
      <h2 id="panel-name" tabIndex={-1} ref={heading}>
        {animal.name}
      </h2>
      {animal.draft && <p>{site.draftLine}</p>}
    </section>
  );
}
