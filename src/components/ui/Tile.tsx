// Tile (T03): one animal in the list (CH-20). Words only, no scores. The link keeps the plain class
// "tile" and the data-slug attribute that the smoke tests look for.
import type { ComponentChildren } from 'preact';
import { NoPhoto } from './NoPhoto';

export interface TileProps {
  href: string;
  slug: string;
  name: string;
  /** one word under the name, for example "Venomous" (a fact, no advice) */
  note?: string;
  /** one line of words, for example "Easy to spot · Endangered" */
  words?: string;
  /** one quiet line, for example "Lives in 4 parks" */
  meta?: string;
  /** a Tag to show after the meta line, for example Draft */
  tag?: ComponentChildren;
  photo?: { src: string; width: number; height: number };
  /** shown when there is no photo, for example "No photo yet" */
  noPhotoLabel: string;
  /** this animal's panel is open */
  current?: boolean;
  /** the tile under focus, tap or hover: same look as hover, so nothing depends on hover */
  active?: boolean;
  /** the 240 px sidebar form: small round photo and the name only */
  compact?: boolean;
  onClick?: (e: MouseEvent) => void;
  onFocus?: (e: FocusEvent) => void;
  onBlur?: (e: FocusEvent) => void;
  onPointerEnter?: (e: PointerEvent) => void;
  onPointerLeave?: (e: PointerEvent) => void;
}

export function Tile({ href, slug, name, note, words, meta, tag, photo, noPhotoLabel, current, active, compact, ...handlers }: TileProps) {
  return (
    <a
      class="tile"
      href={href}
      data-slug={slug}
      data-compact={compact ? 'true' : undefined}
      data-active={active ? 'true' : undefined}
      aria-current={current ? 'page' : undefined}
      {...handlers}
    >
      <span class="tile-photo">
        {photo ? (
          <img src={photo.src} alt="" width={photo.width} height={photo.height} loading="lazy" decoding="async" />
        ) : (
          <NoPhoto label={noPhotoLabel} />
        )}
      </span>
      <span class="tile-name">{name}</span>
      {!compact && note && <span class="tile-note">{note}</span>}
      {!compact && words && <span class="tile-words">{words}</span>}
      {!compact && (meta || tag) && (
        <span class="tile-meta">
          {meta}
          {tag}
        </span>
      )}
    </a>
  );
}
