// Menu (T03): a short list of actions or choices that opens from a button (S05b, the sort menu).
// Keys: Enter, Space or Down opens it. Up and Down move. Home and End jump. Esc closes and returns
// focus to the button. Tab closes. The only state is open or closed.
import type { ComponentChildren } from 'preact';
import { useCallback, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { useDismiss } from './useDismiss';

export interface MenuItem {
  id: string;
  label: string;
  /** a link item; otherwise onSelect is called with the id */
  href?: string;
}

export interface MenuProps {
  /** accessible name of an icon button ("More actions"), or the unseen lead-in of a text button ("Sort by") */
  label: string;
  /** what the button shows, for example "⋯" or "Easiest to spot" */
  trigger: ComponentChildren;
  /** icon: a round 40 px button. text: a pill with a small arrow. */
  triggerKind?: 'icon' | 'text';
  items: MenuItem[];
  /** when set, the items are choices and this one is ticked */
  selectedId?: string;
  onSelect?: (id: string) => void;
  align?: 'start' | 'end';
  defaultOpen?: boolean;
}

export function Menu({ label, trigger, triggerKind = 'icon', items, selectedId, onSelect, align = 'end', defaultOpen = false }: MenuProps) {
  const [open, setOpen] = useState(defaultOpen);
  const root = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const focusFirst = useRef(false);
  const id = useId();
  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) button.current?.focus();
  }, []);
  useDismiss(open, root, close);

  const itemEls = () => Array.from(list.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? []);

  // A layout effect, so focus is on the first item before the next key arrives (a fast Enter then Down
  // must not land on the button).
  useLayoutEffect(() => {
    if (open && focusFirst.current) {
      focusFirst.current = false;
      const els = itemEls();
      (els.find((el) => el.getAttribute('aria-checked') === 'true') ?? els[0])?.focus();
    }
  }, [open]);

  const openAndFocus = () => {
    focusFirst.current = true;
    setOpen(true);
  };

  const onButtonKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) openAndFocus();
      else itemEls()[0]?.focus();
    }
  };

  const onListKey = (e: KeyboardEvent) => {
    const els = itemEls();
    const at = els.indexOf(document.activeElement as HTMLElement);
    let next = -1;
    if (e.key === 'ArrowDown') next = (at + 1) % els.length;
    else if (e.key === 'ArrowUp') next = (at - 1 + els.length) % els.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = els.length - 1;
    else if (e.key === 'Tab') setOpen(false);
    if (next >= 0) {
      e.preventDefault();
      els[next]?.focus();
    }
  };

  const choose = (item: MenuItem) => {
    onSelect?.(item.id);
    close(true);
  };

  const choices = selectedId !== undefined;
  return (
    <span class="ui-pop" ref={root} data-align={align}>
      <button
        ref={button}
        type="button"
        class={triggerKind === 'icon' ? 'ui-btn ui-btn--icon' : 'ui-btn ui-btn--sm'}
        aria-label={triggerKind === 'icon' ? label : undefined}
        aria-haspopup="menu"
        aria-expanded={open ? 'true' : 'false'}
        aria-controls={id}
        onClick={() => (open ? setOpen(false) : openAndFocus())}
        onKeyDown={onButtonKey}
      >
        {triggerKind === 'icon' ? (
          <span aria-hidden="true">{trigger}</span>
        ) : (
          <>
            <span class="sr-only">{label}: </span>
            <span>{trigger}</span>
            <span aria-hidden="true">▾</span>
          </>
        )}
      </button>
      <ul class="ui-menu-list" id={id} role="menu" aria-label={label} hidden={!open} ref={list} onKeyDown={onListKey}>
        {items.map((item) => {
          const checked = choices ? item.id === selectedId : undefined;
          const role = choices ? 'menuitemradio' : 'menuitem';
          const inner = (
            <>
              {choices && (
                <span class="ui-menu-check" aria-hidden="true">
                  {checked ? '✓' : ''}
                </span>
              )}
              {item.label}
            </>
          );
          return (
            <li role="none" key={item.id}>
              {item.href !== undefined ? (
                <a
                  class="ui-menu-item"
                  role={role}
                  href={item.href}
                  aria-checked={checked === undefined ? undefined : checked ? 'true' : 'false'}
                  tabIndex={-1}
                  onClick={() => choose(item)}
                >
                  {inner}
                </a>
              ) : (
                <button type="button" class="ui-menu-item" role={role} aria-checked={checked === undefined ? undefined : checked ? 'true' : 'false'} tabIndex={-1} onClick={() => choose(item)}>
                  {inner}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </span>
  );
}
