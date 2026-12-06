// Map key (CH-6, CH-7, LR-S4, LR-S5): what pins, numbers, dots and dashed rings mean, and the
// visitor's location state. Opens by itself once on the first visit; after that from the "Map key" button.
import type { Ref } from 'preact';
import { map as copy } from '../../copy/map';
import { roamHere } from '../../state/roam';
import { region } from '../../state/region';
import { regionPath, url } from '../../lib/url';
import { Button } from '../ui';

export interface MapKeyProps {
  id: string;
  open: boolean;
  location: 'unknown' | 'here' | 'denied' | 'outside';
  /** another state we have, when the visitor's place is in it */
  other?: { slug: string; name: string } | null;
  locating: boolean;
  onUseLocation: () => void;
  onClose: () => void;
  cardRef?: Ref<HTMLDivElement>;
}

export function MapKey({ id, open, location, other = null, locating, onUseLocation, onClose, cardRef }: MapKeyProps) {
  return (
    <div
      ref={cardRef}
      id={id}
      class="map-card map-key"
      role="group"
      aria-labelledby={`${id}-title`}
      hidden={!open}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <h2 class="map-card-title" id={`${id}-title`}>
        {copy.key.title}
      </h2>
      <ul class="map-key-rows">
        <li>
          <span class="map-key-icon" aria-hidden="true">
            <svg viewBox="0 0 48 58" width="24" height="29">
              <path class="map-key-pin" d="M17 41.39A18.75 18.75 0 1 1 31 41.39L24 54Z" />
              <circle class="map-key-pin-face" cx="24" cy="24" r="12" />
            </svg>
          </span>
          <span>{copy.key.pin}</span>
        </li>
        <li>
          <span class="map-key-icon" aria-hidden="true">
            <span class="map-key-badge">38</span>
          </span>
          <span>{copy.key.count}</span>
        </li>
        <li>
          <span class="map-key-icon" aria-hidden="true">
            <span class="map-key-dot" />
          </span>
          <span>{copy.key.dot}</span>
        </li>
        <li>
          <span class="map-key-icon" aria-hidden="true">
            <span class="map-key-ring" />
          </span>
          <span>{copy.key.ring}</span>
        </li>
        {import.meta.env.PUBLIC_ROAMERS !== 'off' && roamHere.value && (
          <li data-key="roam">
            <span class="map-key-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22" class="map-key-paw">
                <ellipse cx="12" cy="16" rx="5" ry="4.2" />
                <circle cx="6" cy="9.5" r="2" />
                <circle cx="10" cy="6.5" r="2" />
                <circle cx="14" cy="6.5" r="2" />
                <circle cx="18" cy="9.5" r="2" />
              </svg>
            </span>
            <span>{copy.key.roam}</span>
          </li>
        )}
        {location === 'here' && (
          <li>
            <span class="map-key-icon" aria-hidden="true">
              <span class="map-you-dot" />
            </span>
            <span>{copy.key.you}</span>
          </li>
        )}
      </ul>
      <div class="map-card-actions">
        {location === 'denied' && <p class="map-key-status">{copy.key.locationOff}</p>}
        {location === 'outside' && !other && <p class="map-key-status">{copy.key.outside(region.value.name)}</p>}
        {location === 'outside' && other && (
          <p class="map-key-status">
            {copy.location.inOther(other.name)}{' '}
            <a class="ui-link" href={url(regionPath(other.slug))}>
              {copy.location.seeOther(other.name)}
            </a>
          </p>
        )}
        {location === 'unknown' && (
          <Button size="sm" onClick={onUseLocation} aria-disabled={locating ? 'true' : undefined}>
            {locating ? copy.location.finding : copy.key.useLocation}
          </Button>
        )}
        <Button variant="primary" size="sm" onClick={onClose}>
          {copy.key.done}
        </Button>
      </div>
    </div>
  );
}
