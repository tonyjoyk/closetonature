// Location card (CH-4, CH-5, LR-S4): a card over the sea at the top left of the map, never in front of
// a park. It asks once per visit. The place is used to sort by the nearest park and to show
// "About 45 km from you"; it is never stored or sent.
import { map as copy } from '../../copy/map';
import { regionPath, url } from '../../lib/url';
import { Button } from '../ui';

export interface LocationCardProps {
  /** the state shown */
  state: string;
  note: null | 'outside' | 'other' | 'failed';
  /** the other state the visitor is in (note "other") */
  other?: { slug: string; name: string } | null;
  locating: boolean;
  onUse: () => void;
  onDismiss: () => void;
}

export function LocationCard({ state, note, other = null, locating, onUse, onDismiss }: LocationCardProps) {
  return (
    <section
      class="map-card map-location"
      aria-labelledby="map-location-title"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onDismiss();
        }
      }}
    >
      <h2 class="map-card-title" id="map-location-title">
        {copy.location.title}
      </h2>
      {note === 'other' && other ? (
        <>
          <p role="status">{copy.location.inOther(other.name)}</p>
          <div class="map-card-actions map-card-actions--start">
            <Button variant="primary" size="sm" href={url(regionPath(other.slug))}>
              {copy.location.seeOther(other.name)}
            </Button>
            <Button size="sm" onClick={onDismiss}>
              {copy.location.close}
            </Button>
          </div>
        </>
      ) : note ? (
        <>
          <p role="status">{note === 'outside' ? copy.location.outside(state) : copy.location.failed}</p>
          <div class="map-card-actions">
            <Button size="sm" onClick={onDismiss}>
              {copy.location.close}
            </Button>
          </div>
        </>
      ) : (
        <>
          <p>{copy.location.body}</p>
          <div class="map-card-actions map-card-actions--start">
            <Button variant="primary" size="sm" onClick={onUse} aria-disabled={locating ? 'true' : undefined}>
              {locating ? copy.location.finding : copy.location.use}
            </Button>
            <Button size="sm" onClick={onDismiss}>
              {copy.location.notNow}
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
