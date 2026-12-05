// MapLabel (T03): text on the map. Plain text, not a control.
//   park    a white chip beside a pin; `selected` makes it solid
//   town    ink text with a white halo
//   region  a neighbouring state, quiet italic with a white halo
//   sea     the sea's name, same as region
import type { ComponentChildren } from 'preact';

export interface MapLabelProps {
  kind: 'park' | 'town' | 'region' | 'sea';
  selected?: boolean;
  children?: ComponentChildren;
}

export function MapLabel({ kind, selected = false, children }: MapLabelProps) {
  return (
    <span class={`ui-maplabel ui-maplabel--${kind}`} data-selected={selected ? 'true' : undefined}>
      {children}
    </span>
  );
}
