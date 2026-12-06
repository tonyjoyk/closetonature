// Island root (plan 2.2). Only T02 and T12 edit this file (rule C-3).
// Mounts the four areas at fixed paths. Each area reads and writes the one store in src/state/store.ts.
import { useEffect } from 'preact/hooks';
import FlagDialog from '../flag/FlagDialog';
import ListPane from '../list/ListPane';
import MapPane from '../map/MapPane';
import Panel from '../panel/Panel';
import PhoneNote from '../states/PhoneNote';
import type { Region } from '../../lib/region';
import type { StateIndex } from '../../lib/types';
import { closeKey, keyOpen } from '../../state/map';
import { closePanel, initStore, openAnimal, startUrlSync } from '../../state/store';

interface Props {
  index: StateIndex;
  /** the state this page shows, from the page (G6b): the island never reads it from a global */
  region: Region;
  /** the page's own path, with the base; the browser's query string is applied after hydration */
  path: string;
}

let initialisedInBrowser = false;

export default function App({ index, region, path }: Props) {
  // On the server, every page render starts from its own path. In the browser, start from the same
  // path so hydration matches the HTML, then follow the real URL once mounted.
  if (typeof window === 'undefined') initStore(index, { pathname: path }, { region });
  else if (!initialisedInBrowser) {
    initialisedInBrowser = true;
    initStore(index, { pathname: path }, { region });
  }

  useEffect(() => startUrlSync(), []);

  useEffect(() => {
    // Esc closes the top layer only (plan 2.8). Layers above the panel stop the event themselves.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      if (openAnimal.value) {
        e.preventDefault();
        closePanel();
      } else if (keyOpen.peek()) {
        // The map key is the top layer on the home page; it keeps its own Esc when focus is inside it.
        e.preventDefault();
        closeKey();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div class="app" data-open={openAnimal.value ? 'true' : 'false'}>
      {/* Below 720 px wide only (S14); phone.css puts it first and hides the map. */}
      <PhoneNote />
      <MapPane />
      <ListPane />
      <Panel />
      <FlagDialog />
    </div>
  );
}
