// The phone note (S14, review decision 5, option B). Shown only below 720 px wide. It sits above the
// animal's page, which stays readable below it; the map is hidden (src/styles/phone.css).
import { useRef, useState } from 'preact/hooks';
import { phone } from '../../copy/pages';
import { openAnimal } from '../../state/store';
import { Button } from '../ui';
import '../../styles/phone.css';

export default function PhoneNote() {
  const [message, setMessage] = useState('');
  const [fallback, setFallback] = useState(false);
  const field = useRef<HTMLInputElement>(null);

  async function copy() {
    const href = window.location.href;
    try {
      await navigator.clipboard.writeText(href);
      setFallback(false);
      setMessage(phone.copied);
    } catch {
      // No clipboard (an insecure page or an old phone): show the link, selected, to copy by hand.
      setFallback(true);
      setMessage(phone.copyFailed);
      setTimeout(() => field.current?.select(), 0);
    }
  }

  return (
    <aside class="phone-note" aria-labelledby="phone-note-title" data-area="phone-note">
      <h2 id="phone-note-title" class="phone-note-title">
        {phone.heading}
      </h2>
      <p>{openAnimal.value ? phone.body : phone.bodyHome}</p>
      <Button variant="primary" onClick={copy} class="phone-note-copy">
        {phone.copy}
      </Button>
      <p class="ui-small ui-quiet" role="status">
        {message}
      </p>
      {fallback && <input ref={field} class="ui-input ui-input--square" readOnly value={window.location.href} aria-label={phone.linkLabel} />}
    </aside>
  );
}
