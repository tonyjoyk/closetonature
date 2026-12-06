// The unknown-link page content (S15, fourth card): a plain answer, a search and "See all animals".
// The search lists matching animals as links, so it works on a page that has no map and no store.
import { useId, useState } from 'preact/hooks';
import { notFound } from '../../copy/pages';
import { matchesQuery } from '../../lib/search';
import { animalUrl, regionPath, url } from '../../lib/url';
import { Button } from '../ui';
import './states.css';

export interface NotFoundProps {
  animals: { slug: string; name: string }[];
  /** the state whose animals these are (the 404 page is the default state's) */
  state: string;
}

const MAX_SHOWN = 8;

export default function NotFound({ animals, state }: NotFoundProps) {
  const [q, setQ] = useState('');
  const listId = useId();
  const matches = q.trim() ? animals.filter((a) => matchesQuery(a.name, q)) : [];
  return (
    <div class="state-notfound">
      <h1>{notFound.heading}</h1>
      <p>{notFound.body(animals.length)}</p>
      <div class="ui-field">
        <label class="sr-only" for="notfound-search">
          {notFound.searchLabel}
        </label>
        <input
          id="notfound-search"
          class="ui-input"
          type="search"
          autocomplete="off"
          placeholder={notFound.searchPlaceholder}
          value={q}
          aria-controls={listId}
          onInput={(e) => setQ((e.target as HTMLInputElement).value)}
        />
      </div>
      <p class="ui-small ui-quiet" role="status">
        {q.trim() ? notFound.results(matches.length) : ''}
      </p>
      <ul class="state-matches" id={listId}>
        {matches.slice(0, MAX_SHOWN).map((a) => (
          <li key={a.slug}>
            <a href={animalUrl(a.slug, state)}>{a.name}</a>
          </li>
        ))}
      </ul>
      <div>
        <Button href={url(regionPath(state))}>{notFound.seeAll}</Button>
      </div>
    </div>
  );
}
