// The sections of the animal panel (T10), in the order of CH-29: score cards, best chance, Where in
// the state, How to spot, Trend with favourite food, Relatives with Also found in, then the footer.
// Plain markup from the published record. Behaviour (scrolling, focus, URL) lives in Panel.tsx.
import type { ComponentChildren } from 'preact';
import {
  scoreWords,
  bestChance as bestCopy,
  footer as footerCopy,
  howToSpot as spotCopy,
  lightEntry,
  more as moreCopy,
  panelText,
  places as placesCopy,
  scoreCards,
  trendSection,
} from '../../copy/panel';
import { outOfTen, riskNumber, riskWord, spotWord, trendScopeWord, trendWord } from '../../lib/scores';
import type { IndexAnimal, IndexPark, PublishedAnimal } from '../../lib/types';
import { animalUrl, url } from '../../lib/url';
import { region } from '../../state/region';
import { Popover, ScoreCard, Tag } from '../ui';
import { anyDraft, bestPark, lastCheck, monthsText, nameKey, orderParks, orderWays, sourcesOf, splitRow } from './format';

export interface SectionsProps {
  animal: PublishedAnimal;
  /** every animal in the guide, to link relatives */
  animals: readonly IndexAnimal[];
  park: (slug: string) => IndexPark | undefined;
  /** the park the visitor chose on the map, if any: its row comes first in Where in the state */
  chosen?: string | null;
  /** "(how to spot it)", "Overview" and the section links all go through this */
  onJump: (id: string, e: MouseEvent) => void;
  onShowPark: (slug: string) => void;
  onOpenAnimal: (slug: string, e: MouseEvent) => void;
  onFlag: () => void;
}

/** ↗ for links that leave the site. Hidden from screen readers; the link says "(opens in a new tab)". */
export function OutArrow() {
  return (
    <svg class="ap-out" viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
      <path d="M3.5 8.5 8.5 3.5M4.5 3.5h4v4" />
    </svg>
  );
}

export function NewTab() {
  return <span class="sr-only"> {panelText.newTab}</span>;
}

const DraftTag = ({ show }: { show: boolean }) => (show ? <Tag>{panelText.draft}</Tag> : null);

/**
 * Section headings carry no Draft tag (copy review, "How much Draft is on a screen"): the panel says
 * "Draft, not checked yet" once, in the sticky section bar, with the detail one tap away.
 */
function Heading({ id, children, level = 3, extra }: { id: string; children: ComponentChildren; level?: 3 | 4; extra?: ComponentChildren }) {
  const H = level === 3 ? 'h3' : 'h4';
  return (
    <H id={id} class={level === 3 ? 'ap-h3' : 'ap-h4'} tabIndex={-1}>
      {children}
      {extra}
    </H>
  );
}

function ShowOnMap({ park, name, onShowPark }: { park: string; name: string; onShowPark: (slug: string) => void }) {
  return (
    <button type="button" class="ap-linkbtn ap-showmap" onClick={() => onShowPark(park)}>
      {placesCopy.showOnMap}
      <span class="sr-only">{placesCopy.showParkOnMap(name)}</span>
    </button>
  );
}

// ---------------------------------------------------------------- overview

const info = (copy: { infoLabel: string; infoTitle: string; info: string[] | ((state: string) => string[]) }, align: 'start' | 'end') => (
  <Popover label={copy.infoLabel} title={copy.infoTitle} align={align}>
    {(typeof copy.info === 'function' ? copy.info(region.value.name) : copy.info).map((p) => (
      <p key={p}>{p}</p>
    ))}
    <p>
      <a class="ui-link" href={url('how-we-score/')}>
        {scoreCards.howWeScore}
      </a>
    </p>
  </Popover>
);

function RiskCard({ animal, align }: { animal: PublishedAnimal; align: 'start' | 'end' }) {
  const category = animal.risk?.value.category ?? null;
  const held = !!animal.held?.includes('risk');
  const risk = animal.risk ? (animal.risk.value.number ?? riskNumber(category)) : null;
  return (
    <ScoreCard
      id="score-risk"
      label={scoreCards.risk.label}
      word={riskWord(category, held)}
      value={risk}
      readout={risk !== null ? outOfTen(risk) : undefined}
      info={info(scoreCards.risk, align)}
      action={anyDraft(animal.risk) ? <DraftTag show /> : undefined}
      note={held ? scoreWords.heldNote.risk : animal.risk ? (animal.risk.status === 'draft' ? scoreCards.risk.draftNote : scoreCards.risk.note) : undefined}
    />
  );
}

function Scores({ animal, onJump }: Pick<SectionsProps, 'animal' | 'onJump'>) {
  const spot = animal.spotting?.value.score ?? null;
  const held = (f: 'spotting' | 'risk' | 'trend') => !!animal.held?.includes(f);
  const trend = animal.trend?.value ?? null;
  return (
    <div class="ap-scores">
      <ScoreCard
        id="score-spot"
        label={scoreCards.spot.label}
        word={spotWord(spot, held('spotting'))}
        value={spot}
        readout={spot !== null ? outOfTen(spot) : undefined}
        info={info(scoreCards.spot, 'start')}
        action={
          <>
            {(animal.how_to_spot || animal.ways_to_see) && (
              <a class="ui-link" href="#how-to-spot" onClick={(e) => onJump('how-to-spot', e)}>
                {scoreCards.spot.how}
              </a>
            )}
            <DraftTag show={anyDraft(animal.spotting)} />
          </>
        }
        note={held('spotting') ? scoreWords.heldNote.spot : undefined}
      />
      <RiskCard animal={animal} align="end" />
      <ScoreCard
        id="score-trend"
        label={scoreCards.trend.label}
        word={trendWord(trend?.direction, held('trend'))}
        value={null}
        info={info(scoreCards.trend, 'end')}
        action={anyDraft(animal.trend) ? <DraftTag show /> : undefined}
        note={held('trend') ? scoreWords.heldNote.trend : (trendScopeWord(trend?.scope) ?? undefined)}
      />
    </div>
  );
}

/** The best park by the owner's rule (6 Dec 2026): never one with no source. Null: "No best park yet". */
function bestOf(animal: PublishedAnimal, park: SectionsProps['park']) {
  const nameOf = (slug: string) => park(slug)?.name ?? slug;
  const links = animal.parks.filter((l) => park(l.park));
  const sizeOf = (slug: string) => park(slug)?.radiusKm ?? 0;
  return bestPark(links, animal.best_chance?.value.park ?? null, nameOf, sizeOf);
}

function BestChance({ animal, park, onShowPark }: Pick<SectionsProps, 'animal' | 'park' | 'onShowPark'>) {
  const link = bestOf(animal, park);
  const p = link ? park(link.park) : undefined;
  if (!link || !p) {
    return (
      <div class="ui-callout ap-best" data-status="none">
        <p>
          <strong>{bestCopy.label}</strong> {bestCopy.none} {bestCopy.noneMore}
        </p>
      </div>
    );
  }
  // The months and time of day are the editor's, for the animal; they are left out when that fact is held.
  const b = animal.best_chance;
  const months = b ? monthsText(b.value.months, bestCopy.allYear) : '';
  const status = link.status;
  // A best park that no source confirms says so on the same line (copy review M8).
  const caveat = status === 'likely' ? bestCopy.likely : null;
  return (
    <div class="ui-callout ap-best" data-status={status} data-park={p.slug}>
      <p>
        <strong>{bestCopy.label}</strong> {months ? bestCopy.line(p.shortName, months, b?.value.time_of_day ?? null) : bestCopy.parkOnly(p.shortName)}
        {caveat && <> {caveat}</>}
      </p>
      <span class="ap-best-more">
        <ShowOnMap park={p.slug} name={p.name} onShowPark={onShowPark} />
      </span>
    </div>
  );
}

// ---------------------------------------------------------------- where

type ParkLink = PublishedAnimal['parks'][number];
type LinkSource = NonNullable<ParkLink['evidence']>;

/** One source: its name as a link, then its year, or what its records are. */
function SourceText({ src, radiusKm = null }: { src: LinkSource; radiusKm?: number | null }) {
  const link = (
    <a class="ui-link" href={src.url} target="_blank" rel="noopener noreferrer">
      {src.name}
      <span class="sr-only"> {panelText.newTab}</span>
    </a>
  );
  // eBird: "39 of the 68 most recent eBird checklists at the park's hotspots, by 26 observers, 2019 to 2026".
  // The link goes to the park's first hotspot page; nothing more precise is shown.
  if (src.kind === 'ebird') {
    return (
      <>
        {placesCopy.ebirdCount(src.records ?? 0, src.sampled ?? src.records ?? 0)}
        {link}
        {placesCopy.ebirdTail(src.observers ?? 0, src.since, src.until ?? null)}
      </>
    );
  }
  const tail =
    src.kind === 'community'
      ? placesCopy.communityRecords(src.observers ?? 0, src.since)
      : src.kind === 'gbif'
        ? placesCopy.gbifRecords(src.records ?? 0, src.since, radiusKm)
        : placesCopy.sourceYear(src.year);
  return (
    <>
      {link}
      {tail}
    </>
  );
}

const isRecords = (src: LinkSource) => src.kind === 'community' || src.kind === 'gbif' || src.kind === 'ebird';

/** How sure we are of one park, in words, with the source (evidence ladder). */
/** radiusKm: the park's GBIF counting distance, so a count says how far it reaches (review F3). */
function LinkEvidence({ link, radiusKm }: { link: ParkLink; radiusKm: number | null }) {
  const e = link.evidence;
  if (link.status === 'confirmed' && e) {
    return (
      <p class="ap-place-evidence" data-status="confirmed" data-source={e.kind}>
        {e.kind === 'ebird' && !link.also ? placesCopy.ebirdHere : isRecords(e) ? placesCopy.recordedOn : placesCopy.listedIn}
        <SourceText src={e} radiusKm={radiusKm} />
        {link.also && (
          <>
            {placesCopy.andThen}
            {isRecords(link.also) ? placesCopy.andRecordedOn : placesCopy.andListedIn}
            <SourceText src={link.also} radiusKm={radiusKm} />
          </>
        )}
        {placesCopy.end}
      </p>
    );
  }
  if (link.status === 'likely' && e) {
    return (
      <p class="ap-place-evidence" data-status="likely" data-source={e.kind}>
        <span class="ap-place-status">{placesCopy.likely}</span> {placesCopy.basedOnOne}
        {e.kind === 'ebird' && placesCopy.ebirdOn}
        <SourceText src={e} radiusKm={radiusKm} />
        {placesCopy.end}
      </p>
    );
  }
  return (
    <p class="ap-place-evidence" data-status="unconfirmed">
      <span class="ap-place-status">{placesCopy.unconfirmed}</span>
    </p>
  );
}

function Places({ animal, park, chosen = null, onShowPark }: Pick<SectionsProps, 'animal' | 'park' | 'chosen' | 'onShowPark'>) {
  // Light entries have no Best chance line, so no row is marked as best.
  const best = animal.tier === 'more' ? null : (bestOf(animal, park)?.park ?? null);
  const nameOf = (slug: string) => park(slug)?.name ?? slug;
  const rows = orderParks(animal.parks, best, nameOf, chosen).filter((r) => park(r.park));
  // No Draft tag here (copy review M14): each row says how sure we are.
  return (
    <section class="ap-section" id="places" aria-labelledby="places-h">
      <Heading id="places-h">
        {placesCopy.heading(region.value.name)}
      </Heading>
      {/* An animal of the estuaries, the coast or the sea: where it lives first, then its parks, if any (owner's Goa decision 1). */}
      {animal.place && (
        <p class="ap-noplace" data-place-line={animal.place.value}>
          {placesCopy.place(animal.place.value, region.value.name, rows.length > 0)}
        </p>
      )}
      {rows.length === 0 && !animal.place && <p class="ap-noplace">{placesCopy.noPark(region.value.name)}</p>}
      <ul class="ap-places">
        {rows.map((r) => {
          const p = park(r.park)!;
          const isChosen = r.park === chosen;
          return (
            <li key={r.park} data-place={r.park} data-status={r.status} data-chosen={isChosen ? 'true' : undefined}>
              <div class="ap-place-row">
                <span class="ap-place-name">
                  {p.name}
                  {p.statusNote && <span class="ap-place-status-note">{p.statusNote}</span>}
                </span>
                <span class="ap-place-meta">
                  {isChosen && <span class="ap-place-word ap-place-word--chosen">{placesCopy.chosen}</span>}
                  {r.park === best && <span class="ap-place-word">{placesCopy.bestChance}</span>}
                  {!isChosen && <ShowOnMap park={p.slug} name={p.name} onShowPark={onShowPark} />}
                </span>
              </div>
              <LinkEvidence link={r} radiusKm={p.radiusKm ?? null} />
              {r.note && <p class="ap-place-note">{r.note}</p>}
            </li>
          );
        })}
      </ul>
      <p class="ap-source">
        <a class="ui-link" href={url('how-we-score/#parks')}>
          {placesCopy.howWeConfirm}
        </a>
      </p>
    </section>
  );
}

// ---------------------------------------------------------------- how to spot

function HowToSpot({ animal, park }: Pick<SectionsProps, 'animal' | 'park'>) {
  const rows = animal.how_to_spot?.value ?? [];
  // A way at a park with no source never comes first (owner, 6 Dec 2026).
  const sure = new Map<string, string>(animal.parks.map((l) => [l.park, l.status]));
  const ways = orderWays(animal.ways_to_see?.value ?? [], (slug) => (sure.get(slug) ?? 'unconfirmed') === 'unconfirmed');
  return (
    <section class="ap-section" id="how-to-spot" aria-labelledby="how-to-spot-h">
      <div class="ui-callout ap-spot">
        <Heading id="how-to-spot-h">
          {spotCopy.heading}
        </Heading>
        {rows.length ? (
          <dl class="ap-rows">
            {rows.map((row, i) => {
              const { label, text } = splitRow(row);
              return (
                <div class="ap-row" key={i} data-label={label ? 'true' : 'false'}>
                  {label && <dt>{label}</dt>}
                  <dd>{text}</dd>
                </div>
              );
            })}
          </dl>
        ) : (
          <p class="ui-quiet">{spotCopy.none}</p>
        )}
      </div>
      {ways.length > 0 && (
        <>
          <Heading id="ways-h" level={4}>
            {spotCopy.waysHeading}
          </Heading>
          {/* Review F10: the rows read as facts, so say plainly under the heading that they are drafts.
              Not a Draft tag on the heading: the panel shows the tag once, in the section bar (copy review). */}
          {anyDraft(animal.ways_to_see) && <p class="ap-ways-draft ui-small ui-quiet">{spotCopy.waysDraft}</p>}
          <ul class="ap-ways">
            {ways.map((w, i) => {
              const p = w.park ? park(w.park) : undefined;
              const link = w.link?.value ?? null;
              return (
                // One pattern (walkthrough item 6): the way, the park, then "Check the park is open" when there
                // is a link. A way with no link is plain text, not a bordered card, so it never looks like a button.
                <li key={i} class={w.risky ? 'ui-risk-note ap-way ap-way--risky' : link && p ? 'ui-card ap-way' : 'ap-way ap-way--plain'}>
                  {w.risky && (
                    <p class="ap-way-risk">
                      <svg viewBox="0 0 20 18" width="20" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">
                        <path d="M10 1.5 19 16.5H1Z" />
                        <path d="M10 7v4.5" stroke-linecap="round" />
                        <circle cx="10" cy="13.8" r=".6" fill="currentColor" />
                      </svg>
                      <span class="ui-label">{spotCopy.riskLabel}</span>
                    </p>
                  )}
                  <p class="ap-way-title">{w.text}</p>
                  {p && <p class="ap-way-park">{p.name}</p>}
                  {w.risky && w.risk_note && <p class="ap-way-note">{w.risk_note}</p>}
                  {link && p && (
                    <a class="ui-link ap-way-link" href={link} target="_blank" rel="noopener noreferrer" aria-label={`${spotCopy.checkOpenLabel(p.name)} ${panelText.newTab}`}>
                      {spotCopy.checkOpen}
                      <OutArrow />
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
          <p class="ap-source">{spotCopy.waysIntro}</p>
        </>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- trend and food

function Trend({ animal }: Pick<SectionsProps, 'animal'>) {
  const t = animal.trend?.value ?? null;
  const food = animal.favourite_food;
  return (
    <section class="ap-section" id="trend" aria-labelledby="trend-h">
      <Heading id="trend-h">
        {trendSection.heading}
      </Heading>
      {animal.held?.includes('trend') ? (
        <p>
          <strong>{trendSection.heldLead}</strong> {trendSection.held}
        </p>
      ) : t ? (
        <p>
          <strong>{trendSection.lead[t.direction][t.scope]}</strong> {trendSection.scope[t.scope]} {trendSection.noChart(region.value.name)}
        </p>
      ) : (
        <p>
          <strong>{trendSection.noneLead}</strong> {trendSection.none}
        </p>
      )}
      {food && (
        <>
          <Heading id="food-h">
            {moreCopy.foodHeading}
          </Heading>
          <p>{food.value}</p>
        </>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- relatives and places

function Relatives({ animal, animals, onOpenAnimal }: Pick<SectionsProps, 'animal' | 'animals' | 'onOpenAnimal'>) {
  const rel = animal.relatives;
  const also = animal.also_found_in;
  if (!rel && !also) return null;
  const byName = new Map(animals.map((a) => [nameKey(a.name), a]));
  const items = (rel?.value ?? []).map((name) => {
    const a = byName.get(nameKey(name));
    return { name, animal: a && a.slug !== animal.slug ? a : undefined };
  });
  const anyLink = items.some((i) => i.animal);
  return (
    <section class="ap-section" id="relatives" aria-labelledby={rel ? 'relatives-h' : 'also-h'}>
      {rel && (
        <>
          <Heading id="relatives-h">
            {moreCopy.relativesHeading}
          </Heading>
          <ul class="ap-chips">
            {items.map((i) => (
              <li key={i.name}>
                {i.animal ? (
                  <a class="ui-chip ap-chip-link" href={animalUrl(i.animal.slug, region.value.slug)} onClick={(e) => onOpenAnimal(i.animal!.slug, e)}>
                    {i.name}
                    <span aria-hidden="true">→</span>
                  </a>
                ) : (
                  <span class="ui-chip ui-chip--static">{i.name}</span>
                )}
              </li>
            ))}
          </ul>
          {anyLink && <p class="ap-source">{moreCopy.relativesHint}</p>}
        </>
      )}
      {also && (
        <>
          <Heading id="also-h">
            {moreCopy.alsoHeading}
          </Heading>
          <ul class="ap-chips">
            {also.value.map((place) => (
              <li key={place}>
                <span class="ui-chip ui-chip--static">{place}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- footer

function Footer({ animal, onFlag }: Pick<SectionsProps, 'animal' | 'onFlag'>) {
  const src = sourcesOf(animal);
  const check = lastCheck(animal);
  return (
    <footer class="ap-foot">
      <p>{src.names.length ? footerCopy.sources(src.names, src.date) : footerCopy.noSources}</p>
      {animal.draft ? (
        <p>
          <strong>{footerCopy.draft}</strong> {footerCopy.draftMore}
        </p>
      ) : (
        check && <p>{footerCopy.checked(check.date, check.by)}</p>
      )}
      <p class="ap-foot-links">
        <a class="ui-link" href={url('sources/')}>
          {footerCopy.sourcesLink}
        </a>
        <span aria-hidden="true">·</span>
        <button type="button" class="ap-linkbtn" onClick={onFlag}>
          {footerCopy.flag}
        </button>
      </p>
    </footer>
  );
}

// ---------------------------------------------------------------- light entries ("More to spot")

/** The "look for" line of a light entry, and its Wikipedia link. */
function LookFor({ animal }: Pick<SectionsProps, 'animal'>) {
  const line = animal.look_for?.value ?? null;
  const wiki = animal.wikipedia?.value ?? null;
  if (!line && !wiki) return null;
  return (
    <section class="ap-section" id="look-for" aria-labelledby="look-for-h">
      <Heading id="look-for-h">{lightEntry.lookForHeading}</Heading>
      {line && <p>{line}</p>}
      {wiki && (
        <p>
          <a class="ui-link" href={wiki} target="_blank" rel="noopener noreferrer">
            {lightEntry.readMore}
            <OutArrow />
            <NewTab />
          </a>
        </p>
      )}
    </section>
  );
}

/**
 * A light entry (more-animals plan, section 3): only the sections it has. A line says it is a short entry,
 * then the risk card, Where in Kerala, what to look for and the footer. No empty sections.
 */
function LightSections(props: SectionsProps) {
  const { animal, park, onShowPark } = props;
  return (
    <>
      <div id="overview" class="ap-overview" aria-label={panelText.sections.overview} role="group">
        <p class="ap-short">{lightEntry.shortEntry(region.value.name)}</p>
        {(animal.risk || animal.held?.includes('risk')) && (
          <div class="ap-scores ap-scores--one">
            <RiskCard animal={animal} align="start" />
          </div>
        )}
      </div>
      <Places animal={animal} park={park} chosen={props.chosen} onShowPark={onShowPark} />
      <LookFor animal={animal} />
      <Footer animal={animal} onFlag={props.onFlag} />
    </>
  );
}

export function Sections(props: SectionsProps) {
  const { animal, park, onShowPark } = props;
  if (animal.tier === 'more') return <LightSections {...props} />;
  return (
    <>
      <div id="overview" class="ap-overview" aria-label={panelText.sections.overview} role="group">
        <Scores animal={animal} onJump={props.onJump} />
        <BestChance animal={animal} park={park} onShowPark={onShowPark} />
      </div>
      <Places animal={animal} park={park} chosen={props.chosen} onShowPark={onShowPark} />
      <HowToSpot animal={animal} park={park} />
      <Trend animal={animal} />
      <Relatives animal={animal} animals={props.animals} onOpenAnimal={props.onOpenAnimal} />
      <Footer animal={animal} onFlag={props.onFlag} />
    </>
  );
}
