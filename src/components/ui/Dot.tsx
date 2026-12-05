// Dot (T03): a park that has no room for a pin at this zoom. A real button with a 32 px target
// around a small mark. Place it with maplibregl.Marker({ element, anchor: 'center' }).
// States match Pin: normal, selected, faded (outline on paper, no opacity), focused, ring.
import type { Ref } from 'preact';

export interface DotProps {
  /** the full accessible name, for example "Shendurney Wildlife Sanctuary, 9 animals" */
  name: string;
  state?: 'normal' | 'selected' | 'faded';
  ring?: boolean;
  focused?: boolean;
  tabIndex?: number;
  onClick?: (e: MouseEvent) => void;
  buttonRef?: Ref<HTMLButtonElement>;
  [key: string]: unknown;
}

export function Dot({ name, state = 'normal', ring = false, focused = false, tabIndex, onClick, buttonRef, ...rest }: DotProps) {
  return (
    <button
      ref={buttonRef}
      type="button"
      class="ui-dot"
      aria-label={name}
      aria-pressed={state === 'selected' ? 'true' : 'false'}
      data-state={state}
      data-ring={ring ? 'true' : undefined}
      data-focus={focused ? 'true' : undefined}
      tabIndex={tabIndex}
      onClick={onClick}
      {...rest}
    />
  );
}
