// Map area placeholder (T02). T08 replaces it with MapLibre, pins, dots, labels and controls.
import { placeholders } from '../../copy/site';

export default function MapPane() {
  return (
    <div class="map-pane" role="region" aria-label={placeholders.map} data-area="map">
      <p>{placeholders.map}</p>
    </div>
  );
}
