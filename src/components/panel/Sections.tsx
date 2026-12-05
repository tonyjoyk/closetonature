// The sections of the animal panel (T10), in the order of CH-29: score cards, best chance, Where in
// Kerala, How to spot, Trend with favourite food, Relatives with Also found in, then the footer.
// Plain markup from the published record. Behaviour (scrolling, focus, URL) lives in Panel.tsx.
import type { ComponentChildren } from 'preact';
import {
  bestChance as bestCopy,
  footer as footerCopy,
  howToSpot as spotCopy,
  more as moreCopy,
  panelText,
  places as placesCopy,
  scoreCards,
  trendSection,
  formatDate,
} from '../../copy/panel';
import { outOfTen, riskNumber, riskWord, spotWord, trendScopeWord, trendWord } from '../../lib/scores';
import type { IndexAnimal, IndexPark, PublishedAnimal } from '../../lib/types';
import { animalUrl, url } from '../../lib/url';
import { Popover, ScoreCard, Tag } from '../ui';
import { anyDraft, lastCheck, monthsText, nameKey, orderParks, orderWays, sourcesOf, splitRow } from './format';

// Plan 2.4: GBIF records since this year (GBIF_SINCE in scripts/data/schema.mjs, which the island must not import).
const GBIF_SINCE = 2015;

type Fact = { status: 'draft' | 'sourced' | 'checked' } | null | undefined;

export interface SectionsProps {
  animal: PublishedAnimal;
  /** every animal in the guide, to link relatives */
  animals: readonly IndexAnimal[];
  park: (slug: string) => IndexPark | undefined;
  /** "(how?)", "Overview" and the section links all go through this */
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

function Heading({ id, children, draft, level = 3, extra }: { id: string; children: ComponentChildren; draft?: Fact[]; level?: 3 | 4; extra?: ComponentChildren }) {
  const H = level === 3 ? 'h3' : 'h4';
  return (
    <H id={id} class={level === 3 ? 'ap-h3' : 'ap-h4'} tabIndex={-1}>
      {children} <DraftTag show={!!draft && anyDraft(...draft)} />
      {extra}
    </H>
  );
}

function ShowOnMap({ park, name, onShowPark }: { park: string; name: string; onShowPark: (slug: string) => void }) {
  return (
    <button type="button" class="ap-linkbtn" onClick={() => onShowPark(park)}>
      {placesCopy.showOnMap}
      <span class="sr-only">{placesCopy.showParkOnMap(name)}</span>
    </button>
  );
}

// ---------------------------------------------------------------- overview

function Scores({ animal, onJump }: Pick<SectionsProps, 'animal' | 'onJump'>) {
  const spot = animal.spotting?.value.score ?? null;
  const category = animal.risk?.value.category ?? null;
  const risk = animal.risk ? (animal.risk.value.number ?? riskNumber(category)) : null;
  const trend = animal.trend?.value ?? null;
  const info = (copy: { infoLabel: string; infoTitle: string; info: string[] }, align: 'start' | 'end') => (
    <Popover label={copy.infoLabel} title={copy.infoTitle} align={align}>
      {copy.info.map((p) => (
        <p key={p}>{p}</p>
      ))}
      <p>
        <a class="ui-link" href={url('how-we-score/')}>
          {scoreCards.howWeScore}
        </a>
      </p>
    </Popover>
  );
  return (
    <div class="ap-scores">
      <ScoreCard
        id="score-spot"
        label={scoreCards.spot.label}
        word={spotWord(spot)}
        value={spot}
        readout={spot !== null ? outOfTen(spot) : undefined}
        info={info(scoreCards.spot, 'start')}
        action={
          <>
            {(animal.how_to_spot || animal.ways_to_see) && (
              <a class="ui-link" href="#how-to-spot" onClick={(e) => onJump('how-to-spot', e)}>
                {scoreCards.spot.how}
                <span class="sr-only"> {scoreCards.spot.howLabel}</span>
              </a>
            )}
            <DraftTag show={anyDraft(animal.spotting)} />
          </>
        }
      />
      <ScoreCard
        id="score-risk"
        label={scoreCards.risk.label}
        word={riskWord(category)}
        value={risk}
        readout={risk !== null ? outOfTen(risk) : undefined}
        info={info(scoreCards.risk, 'end')}
        action={anyDraft(animal.risk) ? <DraftTag show /> : undefined}
        note={animal.risk ? (animal.risk.status === 'draft' ? scoreCards.risk.draftNote : scoreCards.risk.note) : undefined}
      />
      <ScoreCard
        id="score-trend"
        label={scoreCards.trend.label}
        word={trendWord(trend?.direction)}
        value={null}
        info={info(scoreCards.trend, 'end')}
        action={anyDraft(animal.trend) ? <DraftTag show /> : undefined}
        note={trendScopeWord(trend?.scope) ?? undefined}
      />
    </div>
  );
}

function BestChance({ animal, park, onShowPark }: Pick<SectionsProps, 'animal' | 'park' | 'onShowPark'>) {
  const b = animal.best_chance;
  if (!b) return null;
  const p = park(b.value.park);
  if (!p) return null;
  const months = monthsText(b.value.months, bestCopy.allYear);
  return (
    <div class="ui-callout ap-best">
      <p>
        <strong>{bestCopy.label}</strong> {bestCopy.line(p.shortName, months, b.value.time_of_day ?? null)}
      </p>
      <span class="ap-best-more">
        <DraftTag show={anyDraft(b)} />
        <ShowOnMap park={p.slug} name={p.name} onShowPark={onShowPark} />
      </span>
    </div>
  );
}

// ---------------------------------------------------------------- where

function Places({ animal, park, onShowPark }: Pick<SectionsProps, 'animal' | 'park' | 'onShowPark'>) {
  const best = animal.best_chance?.value.park ?? null;
  const nameOf = (slug: string) => park(slug)?.name ?? slug;
  const rows = orderParks(animal.parks, best, nameOf).filter((r) => park(r.park));
  const gbif = animal.parks.find((r) => r.evidence !== 'listed' && r.source?.retrieved);
  const unconfirmed = animal.parks_status === 'unconfirmed';
  return (
    <section class="ap-section" id="places" aria-labelledby="places-h">
      <Heading id="places-h" draft={animal.parks} extra={unconfirmed ? <span class="ap-unconfirmed">{placesCopy.unconfirmed}</span> : undefined}>
        {placesCopy.heading}
      </Heading>
      {unconfirmed && <p class="ap-source">{placesCopy.unconfirmedNote}</p>}
      <ul class="ap-places">
        {rows.map((r) => {
          const p = park(r.park)!;
          const freq = r.evidence === 'seen-often' ? placesCopy.seenOften : r.evidence === 'seen-sometimes' ? placesCopy.seenSometimes : null;
          return (
            <li key={r.park}>
              <span class="ap-place-name">{p.name}</span>
              <span class="ap-place-meta">
                {r.park === best && <span class="ap-place-word">{placesCopy.bestChance}</span>}
                {freq && <span class="ap-place-word">{freq}</span>}
                <ShowOnMap park={p.slug} name={p.name} onShowPark={onShowPark} />
              </span>
            </li>
          );
        })}
      </ul>
      {gbif?.source?.retrieved && <p class="ap-source">{placesCopy.evidence(GBIF_SINCE, formatDate(gbif.source.retrieved))}</p>}
    </section>
  );
}

// ---------------------------------------------------------------- how to spot

function HowToSpot({ animal, park }: Pick<SectionsProps, 'animal' | 'park'>) {
  const rows = animal.how_to_spot?.value ?? [];
  const ways = orderWays(animal.ways_to_see?.value ?? []);
  return (
    <section class="ap-section" id="how-to-spot" aria-labelledby="how-to-spot-h">
      <div class="ui-callout ap-spot">
        <Heading id="how-to-spot-h" draft={[animal.how_to_spot]}>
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
          <Heading id="ways-h" level={4} draft={[animal.ways_to_see]}>
            {spotCopy.waysHeading}
          </Heading>
          <ul class="ap-ways">
            {ways.map((w, i) => {
              const p = w.park ? park(w.park) : undefined;
              const link = w.link?.value ?? null;
              return (
                <li key={i} class={w.risky ? 'ui-risk-note ap-way ap-way--risky' : 'ui-card ap-way'}>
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
                  {p && !w.text.includes(p.shortName) && <p class="ap-way-park">{p.name}</p>}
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
      <Heading id="trend-h" draft={[animal.trend]}>
        {trendSection.heading}
      </Heading>
      {t ? (
        <p>
          <strong>{trendSection.lead[t.direction][t.scope]}</strong> {trendSection.scope[t.scope]} {trendSection.noChart}
        </p>
      ) : (
        <p>
          <strong>{trendSection.noneLead}</strong> {trendSection.none}
        </p>
      )}
      {food && (
        <>
          <Heading id="food-h" draft={[food]}>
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
          <Heading id="relatives-h" draft={[rel]}>
            {moreCopy.relativesHeading}
          </Heading>
          <ul class="ap-chips">
            {items.map((i) => (
              <li key={i.name}>
                {i.animal ? (
                  <a class="ui-chip ap-chip-link" href={animalUrl(i.animal.slug)} onClick={(e) => onOpenAnimal(i.animal!.slug, e)}>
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
          <Heading id="also-h" draft={[also]}>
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

export function Sections(props: SectionsProps) {
  const { animal, park, onShowPark } = props;
  return (
    <>
      <div id="overview" class="ap-overview" aria-label={panelText.sections.overview} role="group">
        <Scores animal={animal} onJump={props.onJump} />
        <BestChance animal={animal} park={park} onShowPark={onShowPark} />
      </div>
      <Places animal={animal} park={park} onShowPark={onShowPark} />
      <HowToSpot animal={animal} park={park} />
      <Trend animal={animal} />
      <Relatives animal={animal} animals={props.animals} onOpenAnimal={props.onOpenAnimal} />
      <Footer animal={animal} onFlag={props.onFlag} />
    </>
  );
}
