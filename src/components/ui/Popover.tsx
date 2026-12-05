// Popover (T03): a small note that opens from a button, such as the (i) on a score card (S06).
// Opens on click or Enter, never on hover. Esc or a click outside closes it. The only state is open or closed.
import type { ComponentChildren } from 'preact';
import { useCallback, useId, useRef, useState } from 'preact/hooks';
import { useDismiss } from './useDismiss';

export interface PopoverProps {
  /** accessible name of the button, for example "About the chance of spotting" */
  label: string;
  /** what the button shows; defaults to the letter i */
  trigger?: ComponentChildren;
  /** bold first line inside the popover */
  title?: string;
  children?: ComponentChildren;
  /** which edge of the button the popover lines up with */
  align?: 'start' | 'end';
  side?: 'bottom' | 'top';
  /** round 32 px (i) button, or a text button */
  triggerKind?: 'icon' | 'text';
  defaultOpen?: boolean;
}

export function Popover({ label, trigger = 'i', title, children, align = 'end', side = 'bottom', triggerKind = 'icon', defaultOpen = false }: PopoverProps) {
  const [open, setOpen] = useState(defaultOpen);
  const root = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) button.current?.focus();
  }, []);
  useDismiss(open, root, close);

  return (
    <span class="ui-pop" ref={root} data-align={align} data-side={side}>
      <button
        ref={button}
        type="button"
        class={triggerKind === 'icon' ? 'ui-btn ui-btn--icon ui-btn--sm' : 'ui-btn ui-btn--sm'}
        aria-label={label}
        aria-expanded={open ? 'true' : 'false'}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
      >
        <span aria-hidden="true">{trigger}</span>
      </button>
      <div class="ui-pop-panel" id={id} role="group" aria-label={label} hidden={!open}>
        {title && <p class="ui-pop-title">{title}</p>}
        {children}
      </div>
    </span>
  );
}
