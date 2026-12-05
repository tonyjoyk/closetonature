// Pin (T03): a park on the map (CH-8, CH-9, LR-S14). A real button, 48 by 58 px.
// Place it with maplibregl.Marker({ element, anchor: 'bottom', offset: [0, 4] }): the tip is at the
// bottom centre, 4 px above the bottom edge.
//
// States:
//   normal    photo in an ink ring with a white halo; white badge with the park's count
//   selected  thicker ring, solid badge
//   faded     an outline on a paper disc with the count inside. No photo and no opacity (LR-S14).
//   focused   the keyboard focus ring (lagoon, white on both sides) and a solid badge.
//             `focused` shows the same look without real focus, for the arrow-key model in plan 2.8.
//   ring      a dashed ring: this park has the animal under focus or the open animal
//   empty     count is 0: no ranked pin with "0". It draws a plain dot (the Dot's look) on the same point,
//             and keeps its name ("Neyyar Wildlife Sanctuary, 0 animals") and its states.
import type { Ref } from 'preact';

export interface PinProps {
  /** the full accessible name. It must contain the count as shown: "Periyar Tiger Reserve, 22 animals". */
  name: string;
  /** the park's number of animals in the current filter */
  count?: number;
  /** photo of the easiest animal to see there; a small square crop. Without it the pin shows the no-photo mark. */
  photo?: string;
  state?: 'normal' | 'selected' | 'faded';
  ring?: boolean;
  focused?: boolean;
  /** -1 when the map group handles arrow keys (plan 2.8) */
  tabIndex?: number;
  onClick?: (e: MouseEvent) => void;
  buttonRef?: Ref<HTMLButtonElement>;
  [key: string]: unknown;
}

// Circle centre (24, 24), radius 18.75, pointer tip at (24, 54).
const BODY = 'M17 41.39A18.75 18.75 0 1 1 31 41.39L24 54Z';

export function Pin({ name, count, photo, state = 'normal', ring = false, focused = false, tabIndex, onClick, buttonRef, ...rest }: PinProps) {
  const faded = state === 'faded';
  const empty = count === 0;
  return (
    <button
      ref={buttonRef}
      type="button"
      class="ui-pin"
      aria-label={name}
      aria-pressed={state === 'selected' ? 'true' : 'false'}
      data-state={state}
      data-ring={ring ? 'true' : undefined}
      data-focus={focused ? 'true' : undefined}
      data-empty={empty ? 'true' : undefined}
      tabIndex={tabIndex}
      onClick={onClick}
      {...rest}
    >
      <svg viewBox="0 0 48 58" aria-hidden="true" focusable="false">
        <circle class="ui-pin-focus-under" cx="24" cy="24" r="26.5" />
        <circle class="ui-pin-focus" cx="24" cy="24" r="26.5" />
        {ring && <circle class="ui-pin-ring-under" cx="24" cy="24" r="26" />}
        <path class="ui-pin-halo" d={BODY} />
        {ring && <circle class="ui-pin-ring" cx="24" cy="24" r="26" />}
        <path class="ui-pin-body" d={BODY} />
      </svg>
      <span class="ui-pin-face" aria-hidden="true">
        {faded ? (
          (count ?? '')
        ) : photo ? (
          <img src={photo} alt="" width={36} height={36} />
        ) : (
          <svg class="ui-pin-nophoto" viewBox="0 0 52 30" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            <path d="M2 27C6 14 18 3 33 3c7 0 12 3 17 8-6 9-17 15-32 15H2Z" />
          </svg>
        )}
      </span>
      {count !== undefined && !faded && (
        <span class="ui-pin-badge" aria-hidden="true">
          {count}
        </span>
      )}
    </button>
  );
}
