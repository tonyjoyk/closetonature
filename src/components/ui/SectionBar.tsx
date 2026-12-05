// SectionBar (T03): the row of section links in the animal panel (S05). The owner makes it sticky
// and tells it which section is current. The current link has a thick underline and darker text,
// and aria-current for screen readers. An optional `end` slot sits after the links, outside the list,
// for one status word such as the panel's Draft note.
import type { ComponentChildren } from 'preact';

export interface SectionLink {
  id: string;
  label: string;
  href: string;
}

export interface SectionBarProps {
  /** accessible name of the row, for example "Sections" */
  label: string;
  items: SectionLink[];
  current?: string;
  onSelect?: (id: string, e: MouseEvent) => void;
  /** shown after the links, for example a Draft Popover */
  end?: ComponentChildren;
}

export function SectionBar({ label, items, current, onSelect, end }: SectionBarProps) {
  return (
    <div class="ui-sectionbar" data-end={end ? 'true' : undefined}>
      <nav aria-label={label}>
        <ul>
          {items.map((item) => (
            <li key={item.id}>
              <a href={item.href} aria-current={item.id === current ? 'location' : undefined} onClick={onSelect ? (e) => onSelect(item.id, e) : undefined}>
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {end && <div class="ui-sectionbar-end">{end}</div>}
    </div>
  );
}
