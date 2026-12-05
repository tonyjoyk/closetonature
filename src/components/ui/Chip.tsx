// Chip (T03): a filter toggle, a link, a removable scope chip or a plain label.
import type { ComponentChildren } from 'preact';

export interface ChipProps {
  /**
   * toggle: a filter button with aria-pressed.
   * remove: the filled scope chip; the whole chip is the button and `removeLabel` is its name.
   * link: goes to `href`.
   * static: text only, for lists such as favourite food.
   */
  kind?: 'toggle' | 'remove' | 'link' | 'static';
  pressed?: boolean;
  /** shown after the label, for example the number of birds */
  count?: number;
  href?: string;
  /** small round photo before the label (the "You looked at" row) */
  photo?: string;
  /** accessible name for kind="remove", for example "Show all of Kerala" */
  removeLabel?: string;
  onClick?: (e: MouseEvent) => void;
  class?: string;
  children?: ComponentChildren;
  [key: string]: unknown;
}

export function Chip({ kind = 'toggle', pressed = false, count, href, photo, removeLabel, onClick, class: cls, children, ...rest }: ChipProps) {
  const inner = (
    <>
      {photo !== undefined && <img class="ui-chip-photo" src={photo} alt="" width={22} height={22} loading="lazy" />}
      <span>{children}</span>
      {count !== undefined && <span class="ui-chip-count">{count}</span>}
      {kind === 'remove' && (
        <span class="ui-chip-x" aria-hidden="true">
          ✕
        </span>
      )}
    </>
  );
  const base = `ui-chip${cls ? ` ${cls}` : ''}`;
  if (kind === 'static') {
    return (
      <span class={`${base} ui-chip--static`} {...rest}>
        {inner}
      </span>
    );
  }
  if (kind === 'link') {
    return (
      <a class={base} href={href} onClick={onClick} {...rest}>
        {inner}
      </a>
    );
  }
  if (kind === 'remove') {
    return (
      <button type="button" class={`${base} ui-chip--on`} aria-label={removeLabel} onClick={onClick} {...rest}>
        {inner}
      </button>
    );
  }
  return (
    <button type="button" class={base} aria-pressed={pressed ? 'true' : 'false'} onClick={onClick} {...rest}>
      {inner}
    </button>
  );
}
