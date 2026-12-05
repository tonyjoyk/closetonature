// State of Flag for review that is not in the one store (a slice file, plan 2.8). The store's
// ui.flagOpen decides whether the form is open. This file adds the section and the thank-you note.
// Other areas open the form in one of two ways:
//   - call openFlag('how-to-spot') from this file, or
//   - dispatch document.dispatchEvent(new CustomEvent('ctn:open-flag', { detail: { section } })).
import { signal } from '@preact/signals';
import { setUi } from '../../state/store';

export const OPEN_EVENT = 'ctn:open-flag';

/** The panel section the visitor was reading, if the caller knows it. Empty: the form works it out. */
export const flagSection = signal('');

/** 'sent': a flag reached the endpoint. 'github': the issue page was opened. null: nothing to say. */
export const flagNotice = signal<null | 'sent' | 'github'>(null);

export function openFlag(section = ''): void {
  flagSection.value = section;
  flagNotice.value = null;
  setUi({ flagOpen: true });
}

export function closeFlag(): void {
  setUi({ flagOpen: false });
}
