// Popover (T03): a small note that opens from a button, such as the (i) on a score card (S06).
// Opens on click or Enter, never on hover. Esc or a click outside closes it. The only state is open or closed.
import type { ComponentChildren } from 'preact';
import { useCallback, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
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
  /** round 32 px (i) button, a text button, or a Tag (the trigger is the Tag, for example Draft) */
  triggerKind?: 'icon' | 'text' | 'tag';
  defaultOpen?: boolean;
  /** render the note only while it is open, so its words are not on the page twice when closed */
  lazy?: boolean;
}

export function Popover({ label, trigger = 'i', title, children, align = 'end', side = 'bottom', triggerKind = 'icon', defaultOpen = false, lazy = false }: PopoverProps) {
  const [open, setOpen] = useState(defaultOpen);
  const root = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) button.current?.focus();
  }, []);
  useDismiss(open, root, close);

  // Opens upward when there is no room below and more room above (walkthrough item 8), so the last line
  // and the "How we score" link are never under the bottom of the window.
  const panel = useRef<HTMLDivElement>(null);
  const [flip, setFlip] = useState(false);
  useLayoutEffect(() => {
    if (!open) {
      setFlip(false);
      return;
    }
    const p = panel.current;
    const b = button.current;
    if (!p || !b || side !== 'bottom') return;
    const h = p.getBoundingClientRect().height;
    const r = b.getBoundingClientRect();
    const below = window.innerHeight - r.bottom - 8;
    const above = r.top - 8;
    setFlip(h > below && above > below);
  }, [open, side]);

  return (
    <span class="ui-pop" ref={root} data-align={align} data-side={flip ? 'top' : side}>
      <button
        ref={button}
        type="button"
        class={triggerKind === 'icon' ? 'ui-btn ui-btn--icon ui-btn--sm' : triggerKind === 'tag' ? 'ui-tag-btn' : 'ui-btn ui-btn--sm'}
        aria-label={label}
        aria-expanded={open ? 'true' : 'false'}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
      >
        <span aria-hidden="true">{trigger}</span>
      </button>
      <div class="ui-pop-panel" ref={panel} id={id} role="group" aria-label={label} hidden={!open}>
        {(open || !lazy) && title && <p class="ui-pop-title">{title}</p>}
        {(open || !lazy) && children}
      </div>
    </span>
  );
}
