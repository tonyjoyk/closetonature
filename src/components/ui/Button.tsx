// Button and IconButton (T03). Rules: DESIGN.md. All text comes in as props or children from src/copy/.
import type { ComponentChildren, Ref } from 'preact';

type Rest = Record<string, unknown>;

export interface ButtonProps extends Rest {
  /** primary: the one main action in a group. secondary: everything else. */
  variant?: 'primary' | 'secondary';
  /** md is 40 px tall, sm is 32 px */
  size?: 'md' | 'sm';
  /** renders a link that looks like a button */
  href?: string;
  /** opens the link in a new tab, with rel set */
  external?: boolean;
  type?: 'button' | 'submit';
  disabled?: boolean;
  class?: string;
  buttonRef?: Ref<HTMLButtonElement>;
  children?: ComponentChildren;
}

const cx = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(' ');

export function Button({ variant = 'secondary', size = 'md', href, external, type = 'button', disabled, class: cls, buttonRef, children, ...rest }: ButtonProps) {
  const className = cx('ui-btn', variant === 'primary' && 'ui-btn--primary', size === 'sm' && 'ui-btn--sm', cls);
  if (href !== undefined && !disabled) {
    return (
      <a class={className} href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <button ref={buttonRef} type={type} class={className} disabled={disabled} {...rest}>
      {children}
    </button>
  );
}

export interface IconButtonProps extends Rest {
  /** the accessible name, also shown as the tooltip */
  label: string;
  /** round for (i), the menu and Close. square for map controls. */
  shape?: 'round' | 'square';
  size?: 'md' | 'sm';
  /** which side the tooltip opens on; use left for controls at the right edge of the map */
  tipSide?: 'top' | 'bottom' | 'left';
  /** adds the on-map focus ring with a white edge */
  onMap?: boolean;
  disabled?: boolean;
  class?: string;
  buttonRef?: Ref<HTMLButtonElement>;
  /** the glyph or icon; hidden from screen readers */
  children?: ComponentChildren;
}

/** A button that shows only a glyph. Its name is in aria-label and in a tooltip that also shows on focus. */
export function IconButton({ label, shape = 'round', size = 'md', tipSide = 'top', onMap, disabled, class: cls, buttonRef, children, ...rest }: IconButtonProps) {
  return (
    <button
      ref={buttonRef}
      type="button"
      class={cx('ui-btn', 'ui-btn--icon', 'ui-tip', size === 'sm' && 'ui-btn--sm', shape === 'square' && 'ui-btn--square', onMap && 'on-map', cls)}
      aria-label={label}
      data-tip={label}
      data-tip-side={tipSide}
      disabled={disabled}
      {...rest}
    >
      <span aria-hidden="true">{children}</span>
    </button>
  );
}
