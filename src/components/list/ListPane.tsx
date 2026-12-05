// List area placeholder (T02). Renders real tiles from published data, so the list paints before any
// script runs. T09 replaces it with filters, sort, search and the full tile.
import { placeholders, site } from '../../copy/site';
import { animalUrl, url } from '../../lib/url';
import { openAnimal, openAnimalBySlug, visibleAnimals } from '../../state/store';

function onTileClick(e: MouseEvent, slug: string) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (openAnimalBySlug(slug)) e.preventDefault();
}

export default function ListPane() {
  const animals = visibleAnimals.value;
  const open = openAnimal.value;
  return (
    <section class="list-pane" id="animal-list" aria-labelledby="list-heading" data-area="list">
      <h1 id="list-heading">{placeholders.listHeading(animals.length)}</h1>
      <p class="demo-line">{site.demoLine}</p>
      <ul class="tiles">
        {animals.map((a) => (
          <li key={a.slug}>
            <a
              class="tile"
              href={animalUrl(a.slug)}
              data-slug={a.slug}
              aria-current={open === a.slug ? 'page' : undefined}
              onClick={(e) => onTileClick(e, a.slug)}
            >
              <span class="tile-photo">
                {a.photo ? <img src={url(a.photo.s480)} alt="" width={480} height={300} loading="lazy" /> : placeholders.noPhoto}
              </span>
              <span class="tile-name">{a.name}</span>
              <span class="tile-meta">
                {placeholders.groups[a.group]} · {placeholders.livesIn(a.parks.length)}
                {a.draft ? ` · ${placeholders.draftTag}` : ''}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
