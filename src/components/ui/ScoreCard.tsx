// ScoreCard and ScoreBar (T03, CH-27). Order: label, word, then the number in words, then the bar.
// The number is always written as words on screen ("4 out of 10"), so the bar is decoration for
// screen readers. Used on its own, the bar is an image named with the same words.
import type { ComponentChildren } from 'preact';

export interface ScoreBarProps {
  /** 0 to `outOf` */
  value: number;
  outOf?: number;
  /** for example "4 out of 10". Leave out when the same words are next to the bar. */
  label?: string;
}

export function ScoreBar({ value, outOf = 10, label }: ScoreBarProps) {
  const cells = Array.from({ length: outOf }, (_, i) => i < Math.round(value));
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' as const };
  return (
    <span class="ui-bar" {...a11y}>
      {cells.map((on, i) => (
        <i key={i} class="ui-bar-cell" data-on={on ? 'true' : 'false'} />
      ))}
    </span>
  );
}

export interface ScoreCardProps {
  /** for example "Chance of spotting" */
  label: string;
  /** the word, shown first and largest: "Hard to spot", "Vulnerable", "Falling", "Not assessed yet" */
  word: string;
  /** 1 to 10, or null when there is no number (trend, or not assessed) */
  value?: number | null;
  /** the number in words, for example "4 out of 10". Needed when `value` is a number. */
  readout?: string;
  /** the (i) Popover */
  info?: ComponentChildren;
  /** links such as "(how?)" */
  action?: ComponentChildren;
  /** a quiet line such as "IUCN Red List, worldwide" */
  note?: string;
  /** a Tag after the label, for example Draft */
  tag?: ComponentChildren;
  id?: string;
}

export function ScoreCard({ label, word, value = null, readout, info, action, note, tag, id }: ScoreCardProps) {
  return (
    <section class="ui-score" aria-labelledby={id ? `${id}-label` : undefined}>
      <div class="ui-score-head">
        <h3 class="ui-score-label" id={id ? `${id}-label` : undefined}>
          {label} {tag}
        </h3>
        {info}
      </div>
      <p class="ui-score-word">{word}</p>
      {value !== null && (
        <>
          {readout && <p class="ui-score-readout">{readout}</p>}
          <ScoreBar value={value} />
        </>
      )}
      {(action || note) && (
        <div class="ui-score-more">
          {action}
          {note && <span class="ui-score-note">{note}</span>}
        </div>
      )}
    </section>
  );
}
