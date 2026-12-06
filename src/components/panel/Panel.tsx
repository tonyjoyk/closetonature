// Animal panel (T10, screens S05 to S08). One scrolling panel with a sticky section bar (CH-25), not tabs.
// Opens from a tile, a pin, a relative or a deep link; the URL is the animal's page (plan 2.3).
// Focus moves to the name on open and back to the opener on close (plan 2.8). Esc is handled by
// App.tsx; popovers and the menu stop it first, so Esc closes the top layer only.
import { useEffect, useRef, useState } from 'preact/hooks';
import { panelText } from '../../copy/panel';
import type { PublishedAnimal } from '../../lib/types';
import { animalUrl, url } from '../../lib/url';
import { details, EMBED_ID, loadDetail, primeDetail, readEmbedded } from '../../state/panel';
import { closePanel, data, region, focusAnimal, getAnimal, getPark, openAnimal, openAnimalBySlug, selectPark, selectedPark, setUi } from '../../state/store';
import { Button, Menu, NoPhoto, Popover, SectionBar, Tag } from '../ui';
import { partsByStatus } from './format';
import { NewTab, OutArrow, Sections } from './Sections';
import { serverDetail } from './serverData';
import './panel.css';
import LoadError from '../states/LoadError';

type SectionId = 'overview' | 'places' | 'how-to-spot' | 'trend' | 'relatives' | 'look-for';
const SECTION_IDS: SectionId[] = ['overview', 'places', 'how-to-spot', 'trend', 'relatives', 'look-for'];
/** A light entry ("More to spot") has only these sections. */
const LIGHT_IDS: SectionId[] = ['overview', 'places', 'look-for'];
const FLAG_EVENT = 'ctn:open-flag'; // listened to by the flag form (src/components/flag)

let hydrated = false;

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** The record for a slug, from the cache, the server, or the page itself (no request on a deep link). */
function detailFor(slug: string): PublishedAnimal | undefined {
  const st = details.value[slug];
  if (st?.status === 'ready') return st.animal;
  if (import.meta.env.SSR) return serverDetail(slug, region.value.slug);
  return readEmbedded(slug) ?? undefined;
}

/** The JSON a page carries for its open animal. "<" is escaped so the text cannot end the script. */
const embedded = new WeakMap<PublishedAnimal, string>();
function embedJson(a: PublishedAnimal): string {
  let s = embedded.get(a);
  if (s === undefined) {
    s = JSON.stringify(a).replace(/</g, '\\u003c');
    embedded.set(a, s);
  }
  return s;
}

/**
 * Most photos are taller than the 2.4 to 1 frame. Cropping them cuts off heads, so a photo narrower than
 * 1.4 to 1 is shown whole, over a blurred copy of itself, and only wide photos fill the frame.
 */
function fitPhoto(img: HTMLImageElement | null) {
  if (!img || !img.complete || !img.naturalWidth) return;
  const fit = img.naturalWidth / img.naturalHeight < 1.4 ? 'contain' : 'cover';
  img.dataset.fit = fit;
  // The frame fills the space beside a tall photo with a soft, blurred copy of the same file (panel.css).
  const frame = img.parentElement;
  if (frame) {
    frame.dataset.fit = fit;
    if (fit === 'contain') frame.style.setProperty('--photo', `url("${img.currentSrc || img.src}")`);
    else frame.style.removeProperty('--photo');
  }
}

/**
 * The panel's one Draft line (copy review, "How much Draft is on a screen"). A Tag in the sticky section
 * bar, so it stays in view while the panel scrolls. It opens on click or Enter, never on hover, and says
 * which parts of this page are drafts. Its name starts with the visible word (WCAG 2.5.3).
 */
function DraftNote({ animal }: { animal: PublishedAnimal }) {
  const t = panelText.draftStatus;
  const { draft, sourced } = partsByStatus(animal);
  return (
    <span class="ap-draft">
      <Popover label={t.label} title={t.title} trigger={<Tag>{panelText.draftStatus.tag}</Tag>} triggerKind="tag" align="end" lazy>
        <p>{t.lead}</p>
        {draft.length > 0 && <p>{t.draftParts(draft.map((k) => t.parts[k]))}</p>}
        {sourced.length > 0 && <p>{t.sourcedParts(sourced.map((k) => t.parts[k]))}</p>}
        <p>{t.places(region.value.name)}</p>
        {animal.venomous && <p>{t.venomous}</p>}
      </Popover>
    </span>
  );
}

export default function Panel() {
  const slug = openAnimal.value;
  const index = slug ? getAnimal(slug) : undefined;
  const animal = slug ? detailFor(slug) : undefined;
  const failed = !!slug && details.value[slug]?.status === 'error';

  const root = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const prevSlug = useRef<string | null>(slug);
  const [current, setCurrent] = useState<SectionId>('overview');
  const [copied, setCopied] = useState<null | 'ok' | 'failed'>(null);
  const copyTimer = useRef<number | undefined>(undefined);
  const jumpLock = useRef(0);
  // Slide in only when opened in the browser, not on a page that arrives with the panel open.
  const enter = useRef(false);
  if (!slug) enter.current = hydrated;

  // Data: keep the page's own record, or fetch it.
  useEffect(() => {
    if (!slug) return;
    const embedded = readEmbedded(slug);
    if (embedded) primeDetail(embedded);
    else void loadDetail(slug);
  }, [slug]);

  // Fetch ahead when a tile or pin is in focus, so the panel opens without a wait.
  useEffect(
    () =>
      focusAnimal.subscribe((s) => {
        if (s && hydrated) void loadDetail(s);
      }),
    [],
  );

  // Focus: to the name on open, back to the opener on close (plan 2.8, CH-24).
  useEffect(() => {
    const prev = prevSlug.current;
    prevSlug.current = slug;
    if (!hydrated) {
      hydrated = true;
      if (slug) jumpToHash(false);
      else enter.current = true;
      return;
    }
    if (slug && slug !== prev) {
      if (!prev) {
        const active = document.activeElement as HTMLElement | null;
        opener.current = active && active !== document.body && !root.current?.contains(active) ? active : null;
      }
      if (root.current) root.current.scrollTop = 0;
      setCurrent('overview');
      heading.current?.focus({ preventScroll: true });
    } else if (!slug && prev) {
      const active = document.activeElement;
      if (active && active !== document.body) return; // the visitor has moved on; leave focus there
      const back =
        (opener.current?.isConnected && opener.current.getClientRects().length ? opener.current : null) ??
        document.querySelector<HTMLElement>(`a.tile[data-slug="${prev}"]`);
      back?.focus();
      opener.current = null;
    }
  }, [slug]);

  // The current section follows the scroll (CH-25).
  useEffect(() => {
    const el = root.current;
    if (!el || !animal) return;
    let frame = 0;
    const onScroll = () => {
      if (performance.now() < jumpLock.current) return; // a jump set the section; let its scroll finish
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setCurrent(sectionAtTop(el)));
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [slug, !!animal]);

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  if (!slug || !index) return null;

  function barHeight(): number {
    return root.current?.querySelector<HTMLElement>('.ap-bar')?.getBoundingClientRect().height ?? 0;
  }

  function sectionAtTop(el: HTMLElement): SectionId {
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) {
      const last = [...SECTION_IDS].reverse().find((id) => el.querySelector(`#${id}`));
      if (last && el.scrollTop > 0) return last;
    }
    const line = el.getBoundingClientRect().top + barHeight() + 24;
    let at: SectionId = 'overview';
    for (const id of SECTION_IDS) {
      const s = el.querySelector<HTMLElement>(`#${id}`);
      if (s && s.getBoundingClientRect().top <= line) at = id;
    }
    return at;
  }

  /** Scrolls the panel to a section, puts it in the URL hash, and moves focus to its heading. */
  function jump(id: SectionId, focus = true) {
    const el = root.current;
    const target = el?.querySelector<HTMLElement>(`#${id}`);
    if (!el || !target) return;
    const top = id === 'overview' ? 0 : el.scrollTop + target.getBoundingClientRect().top - el.getBoundingClientRect().top - barHeight() - 16;
    el.scrollTo({ top: Math.max(0, top), behavior: reducedMotion() ? 'auto' : 'smooth' });
    const hash = id === 'overview' ? '' : `#${id}`;
    history.replaceState(history.state, '', location.pathname + location.search + hash);
    setCurrent(id);
    jumpLock.current = performance.now() + 1000;
    if (focus) {
      const h = id === 'overview' ? heading.current : target.querySelector<HTMLElement>('h3, h4');
      h?.focus({ preventScroll: true });
      if (id !== 'overview') {
        target.setAttribute('data-flash', 'true');
        window.setTimeout(() => target.removeAttribute('data-flash'), 1000);
      }
    }
  }

  /** On a deep link such as #how-to-spot, show that section. */
  function jumpToHash(focus: boolean) {
    const h = location.hash.replace(/^#/, '') as SectionId;
    if (SECTION_IDS.includes(h) && h !== 'overview') requestAnimationFrame(() => jump(h, focus));
  }

  const onJump = (id: string, e: MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    jump(id as SectionId);
  };

  const onOpenAnimal = (s: string, e: MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    // A relative adds a history step: Back returns to this animal (review F9).
    if (openAnimalBySlug(s, { step: true })) e.preventDefault();
  };

  const onShowPark = (park: string) => selectPark(park);

  async function copyLink() {
    const href = new URL(animalUrl(slug!, region.value.slug), location.origin).href;
    try {
      await navigator.clipboard.writeText(href);
      setCopied('ok');
    } catch {
      setCopied('failed');
    }
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(null), 4000);
  }

  function openFlag() {
    const section = current === 'overview' ? '' : current;
    document.dispatchEvent(new CustomEvent(FLAG_EVENT, { detail: { section } }));
    setUi({ flagOpen: true });
  }

  const light = (animal?.tier ?? index.tier) === 'more';
  const sections = (light ? LIGHT_IDS : SECTION_IDS.filter((id) => id !== 'look-for'))
    .filter((id) => id !== 'relatives' || (animal && (animal.relatives || animal.also_found_in)))
    .filter((id) => id !== 'look-for' || (animal && (animal.look_for || animal.wikipedia)))
    .map((id) => ({
    id,
    label: panelText.sections[id],
    href: id === 'overview' ? '#overview' : `#${id}`,
  }));

  const photo = animal?.photo?.value ?? null;
  const wiki = animal?.wikipedia?.value ?? null;
  const name = animal?.name.value ?? index.name;

  return (
    <section ref={root} class="panel animal-panel" id="animal-panel" aria-label={panelText.region} data-area="panel" data-enter={enter.current ? 'true' : undefined}>
      <div class="ap-closebar">
        <button type="button" class="ui-btn ap-close" onClick={() => closePanel()}>
          {panelText.close} <span aria-hidden="true">{panelText.closeGlyph}</span>
        </button>
      </div>

      <figure class="ap-photo">
        <div class="ap-photo-frame">
          {photo ? (
            <img
              src={url(photo.src.s480)}
              srcset={`${url(photo.src.s480)} 480w, ${url(photo.src.s1200)} 1200w`}
              sizes="560px"
              alt={photo.alt ?? panelText.photoAlt(name)}
              decoding="async"
              ref={fitPhoto}
              onLoad={(e) => fitPhoto(e.currentTarget as HTMLImageElement)}
            />
          ) : (
            <NoPhoto label={panelText.noPhoto} />
          )}
        </div>
        {(photo || wiki) && (
          <figcaption class="ap-credit">
            {photo ? (
              <a href={photo.file_page} target="_blank" rel="noopener noreferrer">
                {photo.credit_short ? panelText.photoCreditShort(photo.credit_short) : panelText.photoCredit(photo.author, photo.licence)}
                <OutArrow />
                <NewTab />
              </a>
            ) : (
              <span />
            )}
            {wiki && (
              <a class="ui-link" href={wiki} target="_blank" rel="noopener noreferrer">
                {panelText.morePhotos}
                <OutArrow />
                <NewTab />
              </a>
            )}
          </figcaption>
        )}
      </figure>

      <div class="ap-title">
        <h2 id="panel-name" class="ap-name" tabIndex={-1} ref={heading}>
          {wiki ? (
            <a href={wiki} target="_blank" rel="noopener noreferrer" aria-label={`${panelText.nameOnWikipedia(name)} ${panelText.newTab}`}>
              {name}
              <OutArrow />
            </a>
          ) : (
            name
          )}
        </h2>
        <div class="ap-actions">
          <Button onClick={() => void copyLink()}>{panelText.copyLink}</Button>
          <Menu
            label={panelText.moreActions}
            trigger="⋯"
            items={[
              { id: 'copy', label: panelText.menu.copyLink },
              { id: 'flag', label: panelText.menu.flag },
              { id: 'sources', label: panelText.menu.sources, href: url('sources/') },
            ]}
            onSelect={(id) => {
              if (id === 'copy') void copyLink();
              else if (id === 'flag') openFlag();
            }}
          />
        </div>
        {(animal ? !!animal.venomous : !!index.venomous) && <p class="ap-venom">{panelText.venomous}</p>}
        <p class="ap-copied" role="status">
          {copied === 'ok' ? panelText.linkCopied : copied === 'failed' ? panelText.copyFailed : ''}
        </p>
      </div>

      <div class="ap-bar">
        <SectionBar label={panelText.sectionsLabel} items={sections} current={current} onSelect={onJump} end={animal?.draft ? <DraftNote animal={animal} /> : undefined} />
      </div>

      {animal ? (
        <Sections
          animal={animal}
          animals={data.value?.animals ?? []}
          park={getPark}
          chosen={selectedPark.value}
          onJump={onJump}
          onShowPark={onShowPark}
          onOpenAnimal={onOpenAnimal}
          onFlag={openFlag}
        />
      ) : (
        failed ? (
          <LoadError area="panel" onRetry={() => void loadDetail(slug)} />
        ) : (
          <div class="ap-state" role="status">
            <p>{panelText.loading}</p>
          </div>
        )
      )}

      {animal && <script type="application/json" id={EMBED_ID} data-slug={animal.slug} dangerouslySetInnerHTML={{ __html: embedJson(animal) }} />}
    </section>
  );
}
