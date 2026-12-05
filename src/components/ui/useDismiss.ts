// Shared by Popover and Menu: close on Esc and on a click or focus outside.
// Esc is marked as handled (preventDefault and stopPropagation), so the layer below stays open:
// "Esc closes the top layer only" (plan 2.8). App.tsx skips Esc when defaultPrevented is set.
import type { RefObject } from 'preact';
import { useEffect } from 'preact/hooks';

export function useDismiss(open: boolean, root: RefObject<HTMLElement | null>, close: (returnFocus: boolean) => void) {
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: Event) => {
      if (root.current && !root.current.contains(e.target as Node)) close(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      e.preventDefault();
      e.stopPropagation();
      close(true);
    };
    // Capture, so this runs before listeners on window and document.
    document.addEventListener('pointerdown', onPointer, true);
    document.addEventListener('focusin', onPointer, true);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onPointer, true);
      document.removeEventListener('focusin', onPointer, true);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open, root, close]);
}
