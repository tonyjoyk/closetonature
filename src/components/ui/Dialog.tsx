// Dialog (T03): a modal sheet such as Flag for review (S10). Built on the browser's own <dialog>,
// which keeps focus inside, closes on Esc and returns focus to where it was. The owner of the
// dialog holds the open state and passes it in.
import type { ComponentChildren } from 'preact';
import { useEffect, useId, useRef } from 'preact/hooks';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** the text of the close button, for example "Close" */
  closeLabel: string;
  children?: ComponentChildren;
  /** buttons at the bottom */
  actions?: ComponentChildren;
  /** false draws the dialog in the page flow, for the kit page only */
  modal?: boolean;
}

export function Dialog({ open, onClose, title, closeLabel, children, actions, modal = true }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el || !modal) return;
    if (open && !el.open) el.showModal();
    else if (!open && el.open) el.close();
  }, [open, modal]);

  // Esc on a modal dialog fires "cancel". Mark the key as handled so the panel below stays open.
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && !e.defaultPrevented) {
      e.preventDefault();
      e.stopPropagation();
      onClose();
    }
  };

  return (
    <dialog
      ref={ref}
      class="ui-dialog"
      aria-labelledby={titleId}
      data-inline={modal ? undefined : 'true'}
      open={modal ? undefined : open}
      onKeyDown={onKeyDown}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={() => {
        // The "close" event comes a moment after el.close(). If the dialog was opened again in that
        // moment, it is open now, and this late event must not close it.
        if (open && !ref.current?.open) onClose();
      }}
    >
      <div class="ui-dialog-head">
        <h2 class="ui-dialog-title" id={titleId}>
          {title}
        </h2>
        <button type="button" class="ui-btn ui-btn--sm" onClick={onClose}>
          {closeLabel} <span aria-hidden="true">✕</span>
        </button>
      </div>
      <div class="ui-dialog-body">{children}</div>
      {actions && <div class="ui-dialog-actions">{actions}</div>}
    </dialog>
  );
}
