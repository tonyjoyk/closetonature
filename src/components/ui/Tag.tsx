// Tag (T03): a small word on a heading, such as "Draft". The word carries the meaning, not the colour.
import type { ComponentChildren } from 'preact';

export function Tag({ children, class: cls }: { children?: ComponentChildren; class?: string }) {
  return <span class={`ui-tag${cls ? ` ${cls}` : ''}`}>{children}</span>;
}
