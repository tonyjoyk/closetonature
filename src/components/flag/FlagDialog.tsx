// Flag for review (S10, S18), as in plan 2.7. Opens when ui.flagOpen is true; focus returns to the
// opener on close. The thank-you (S18) shows only after the endpoint confirmed a send.
import { useEffect, useRef, useState } from 'preact/hooks';
import { REASONS, flag } from '../../copy/flag';
import { data, getAnimal, openAnimal, setUi, ui } from '../../state/store';
import { Button, Dialog } from '../ui';
import './flag.css';
import { OPEN_EVENT, closeFlag, flagNotice, flagSection, openFlag } from './flagState';
import {
  MAX_NOTE,
  canSend,
  issueUrl,
  postFlag,
  reasonLabel,
  recordSent,
  repoFromSite,
  sectionFor,
  validEmail,
  type FlagPayload,
  type ReasonId,
} from './send';

type Status = 'idle' | 'sending' | 'failed' | 'limit';

const NOTICE_MS = 8000;

/** Set only by tests, after the page has loaded, so a mocked endpoint can be used without a second build. */
function endpointOverride(): string {
  const v = (globalThis as { __CTN_FLAG_ENDPOINT__?: unknown }).__CTN_FLAG_ENDPOINT__;
  return typeof v === 'string' ? v : '';
}

const visible = (el: Element | null): el is HTMLElement => !!el && el.isConnected && (el as HTMLElement).getClientRects().length > 0;

export default function FlagDialog() {
  const open = ui.value.flagOpen;
  const slug = openAnimal.value;
  const animalName = slug ? (getAnimal(slug)?.name ?? null) : null;

  const [endpoint, setEndpoint] = useState<string>(import.meta.env.PUBLIC_FLAG_ENDPOINT ?? '');
  const [reason, setReason] = useState<ReasonId>('fact');
  const [note, setNote] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [errors, setErrors] = useState<{ note?: boolean; email?: boolean }>({});
  const [status, setStatus] = useState<Status>('idle');
  const opener = useRef<HTMLElement | null>(null);
  const radio = useRef<HTMLInputElement>(null);
  const noteBox = useRef<HTMLTextAreaElement>(null);
  const emailBox = useRef<HTMLInputElement>(null);
  const wasOpen = useRef(false);

  // After the page has loaded: pick up a test endpoint, and let other areas open the form by event.
  useEffect(() => {
    const o = endpointOverride();
    if (o) setEndpoint(o);
    const onOpen = (e: Event) => openFlag(String((e as CustomEvent<{ section?: string }>).detail?.section ?? ''));
    document.addEventListener(OPEN_EVENT, onOpen);
    return () => document.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  // Opening: remember who opened it, start a clean form, put focus on the first choice.
  // Closing: return focus to the opener, or to the animal's name if the opener has gone.
  useEffect(() => {
    if (open && !wasOpen.current) {
      opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setReason('fact');
      setNote('');
      setEmail('');
      setWebsite('');
      setErrors({});
      setStatus('idle');
      radio.current?.focus();
    } else if (!open && wasOpen.current) {
      const back = visible(opener.current) && opener.current !== document.body ? opener.current : document.getElementById('panel-name');
      back?.focus();
    }
    wasOpen.current = open;
  }, [open]);

  // The thank-you goes away by itself.
  useEffect(() => {
    if (!flagNotice.value) return;
    const t = setTimeout(() => (flagNotice.value = null), NOTICE_MS);
    return () => clearTimeout(t);
  }, [flagNotice.value]);

  const repo = repoFromSite(import.meta.env.SITE, import.meta.env.BASE_URL);
  const useGithub = !endpoint;

  function payload(): FlagPayload {
    return {
      animal: animalName ?? '',
      section: sectionFor(reason, flagSection.value),
      reason: reasonLabel(reason),
      note: note.trim(),
      email: useGithub ? '' : email.trim(),
      page: window.location.href,
      dataVersion: data.value?.dataVersion ?? '',
      sentAt: new Date().toISOString(),
      website,
    };
  }

  /** Marks bad fields and puts focus on the first one. */
  function validate(): boolean {
    // GitHub mode asks for no email (review F13), so there is nothing to check.
    const bad = { note: note.trim() === '', email: !useGithub && !validEmail(email.trim()) };
    setErrors(bad);
    if (bad.note) noteBox.current?.focus();
    else if (bad.email) emailBox.current?.focus();
    return !bad.note && !bad.email;
  }

  async function onSubmit(e: Event) {
    e.preventDefault();
    if (status === 'sending' || !validate()) return;
    const p = payload();

    if (useGithub) {
      // No endpoint: open a pre-filled issue. Nothing is sent from here, so there is no thank-you.
      if (!repo) return setStatus('failed');
      window.open(issueUrl(repo, p), '_blank', 'noopener,noreferrer');
      flagNotice.value = 'github';
      closeFlag();
      return;
    }

    if (!canSend()) return setStatus('limit');
    setStatus('sending');
    try {
      await postFlag(endpoint, p);
    } catch {
      setStatus('failed'); // the note stays in the form
      return;
    }
    recordSent();
    setStatus('idle');
    flagNotice.value = 'sent';
    closeFlag();
  }

  const alertText = status === 'failed' ? flag.failed : status === 'limit' ? flag.limit : '';
  const sending = status === 'sending';

  return (
    <>
      <Dialog
        open={open}
        onClose={() => {
          if (!sending) setUi({ flagOpen: false });
        }}
        title={flag.title(animalName)}
        closeLabel={flag.close}
        actions={
          <>
            <Button variant="primary" type="submit" form="flag-form" disabled={sending} aria-busy={sending ? 'true' : undefined}>
              {sending ? flag.sending : useGithub ? flag.github : flag.send}
            </Button>
            <Button type="button" onClick={() => closeFlag()} disabled={sending}>
              {flag.cancel}
            </Button>
            <span class="flag-pagenote ui-small ui-quiet">{flag.pageNote}</span>
          </>
        }
      >
        {useGithub && <p class="flag-account ui-callout">{flag.githubNote}</p>}
        <p class="ui-quiet">{flag.intro}</p>
        <form id="flag-form" class="flag-form" noValidate onSubmit={onSubmit} data-area="flag">
          <fieldset class="flag-reasons">
            <legend class="ui-field-label">{flag.reasonLegend}</legend>
            {REASONS.map((r, i) => (
              <label class="ui-radio" key={r.id}>
                <input
                  type="radio"
                  name="reason"
                  value={r.id}
                  checked={reason === r.id}
                  ref={i === 0 ? radio : undefined}
                  onChange={() => setReason(r.id)}
                />
                <span>{r.label}</span>
              </label>
            ))}
          </fieldset>

          <div class="ui-field">
            <label class="ui-field-label" for="flag-note">
              {flag.noteLabel} <span class="ui-field-hint">{flag.noteHint}</span>
            </label>
            <textarea
              id="flag-note"
              class="ui-textarea"
              ref={noteBox}
              value={note}
              maxLength={MAX_NOTE}
              rows={4}
              aria-invalid={errors.note ? 'true' : undefined}
              aria-describedby={errors.note ? 'flag-note-error' : undefined}
              onInput={(e) => setNote((e.target as HTMLTextAreaElement).value)}
            />
            {errors.note && (
              <p class="flag-error" id="flag-note-error">
                {flag.noteError}
              </p>
            )}
          </div>

          {!useGithub && (
          <div class="ui-field">
            <label class="ui-field-label" for="flag-email">
              {flag.emailLabel} <span class="ui-field-hint">{flag.emailHint}</span>
            </label>
            <input
              id="flag-email"
              class="ui-input"
              ref={emailBox}
              type="email"
              autocomplete="email"
              value={email}
              aria-invalid={errors.email ? 'true' : undefined}
              aria-describedby={errors.email ? 'flag-email-error' : undefined}
              onInput={(e) => setEmail((e.target as HTMLInputElement).value)}
            />
            {errors.email && (
              <p class="flag-error" id="flag-email-error">
                {flag.emailError}
              </p>
            )}
          </div>
          )}

          {/* Honeypot: off screen, out of the tab order, hidden from screen readers. Bots fill it. */}
          <div class="flag-hp" aria-hidden="true">
            <label>
              {flag.honeypotLabel}
              <input type="text" name="website" tabIndex={-1} autocomplete="off" value={website} onInput={(e) => setWebsite((e.target as HTMLInputElement).value)} />
            </label>
          </div>

          <p class="flag-alert" role="alert">
            {alertText}
          </p>
          <p class="ui-small ui-quiet">{useGithub ? flag.githubPrivacy : flag.privacy}</p>
        </form>
      </Dialog>

      <div class="flag-notice-slot" role="status">
        {flagNotice.value && (
          <div class="flag-notice" data-kind={flagNotice.value}>
            <span class="flag-notice-mark" aria-hidden="true">
              {flagNotice.value === 'sent' ? '✓' : 'i'}
            </span>
            <p>
              <strong>{flagNotice.value === 'sent' ? flag.sentTitle : flag.githubOpenedTitle}</strong>
              <br />
              {flagNotice.value === 'sent' ? flag.sentBody : flag.githubOpenedBody}
            </p>
          </div>
        )}
      </div>
    </>
  );
}
