// Flag for review placeholder (T02). T11 replaces it with the form (S10) and the sent state (S18).
import { placeholders } from '../../copy/site';
import { ui } from '../../state/store';

export default function FlagDialog() {
  if (!ui.value.flagOpen) return null;
  return (
    <div role="dialog" aria-label={placeholders.flag} data-area="flag">
      <p>{placeholders.flag}</p>
    </div>
  );
}
