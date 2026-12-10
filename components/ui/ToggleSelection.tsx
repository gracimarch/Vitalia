'use client';

import type { MouseEvent, ReactNode, RefObject } from 'react';
import Link from 'next/link';
import { type IconHandle, useIconHover } from '@animateicons/react';

/**
 * Icon renderer for a {@link ToggleSelection} item.
 * Pass a ReactNode directly, or a function that receives the `useIconHover` ref
 * so the icon animates when the entire toggle item is hovered.
 */
export type ToggleSelectionIcon =
  | ReactNode
  | ((ref: RefObject<IconHandle | null>) => ReactNode);

export interface ToggleSelectionItem<T extends string = string> {
  /** Unique identifier for the item. */
  id: T;
  /** Visible label text. */
  label: string;
  /** Optional icon or render function receiving the animated-icon hover ref. */
  icon?: ToggleSelectionIcon;
  /** Whether this item is currently selected/active. */
  active?: boolean;
  /** When provided, renders a Next.js `Link` instead of a `<button>`. */
  href?: string;
  /** Optional DOM `id` attribute (e.g. `"tab-btn-hoy"` for `aria-labelledby`). */
  domId?: string;
  /** Optional extra CSS class(es) for this specific item. */
  className?: string;
  /** Optional click handler. */
  onClick?: (event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => void;
}

export interface ToggleSelectionProps<T extends string = string> {
  /** Ordered list of toggleable items. */
  items: ToggleSelectionItem<T>[];
  /** Accessible label for the `<nav>` container. */
  ariaLabel: string;
  /** Optional ARIA role for the `<nav>` container (e.g. `"tablist"`). */
  role?: 'tablist' | 'navigation';
  /** CSS class applied to the `<nav>` container. */
  className?: string;
  /** Base CSS class applied to every item (e.g. `"header-nav-link"` or `"me-tab"`). */
  itemClassName?: string;
  /** CSS class appended when `item.active` is `true` (default: `"active"`). */
  activeClassName?: string;
}

function ToggleSelectionRow<T extends string>({
  item,
  isTablist,
  itemClassName,
  activeClassName,
}: {
  item: ToggleSelectionItem<T>;
  isTablist: boolean;
  itemClassName: string;
  activeClassName: string;
}) {
  const hover = useIconHover();
  const iconNode =
    typeof item.icon === 'function' ? item.icon(hover.ref) : item.icon;

  const classes = [
    itemClassName,
    item.className,
    item.active ? activeClassName : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (item.href) {
    return (
      <Link
        id={item.domId}
        href={item.href}
        className={classes}
        onClick={item.onClick}
        aria-current={item.active ? 'page' : undefined}
        {...hover.triggerProps}
      >
        {iconNode}
        {item.label}
      </Link>
    );
  }

  return (
    <button
      type="button"
      id={item.domId}
      role={isTablist ? 'tab' : undefined}
      aria-selected={isTablist ? Boolean(item.active) : undefined}
      aria-pressed={!isTablist ? Boolean(item.active) : undefined}
      className={classes}
      onClick={item.onClick}
      {...hover.triggerProps}
    >
      {iconNode}
      {item.label}
    </button>
  );
}

/**
 * Reusable segmented toggle / navigation bar supporting both route links
 * (e.g. navbar `"Inicio"`, `"Blog"`, `"Mi espacio"`) and interactive tab buttons
 * (e.g. `"Hoy"`, `"Mi plan"`, `"Progreso"`), with built-in animated icon hover bridging.
 */
export function ToggleSelection<T extends string = string>({
  items,
  ariaLabel,
  role,
  className,
  itemClassName = '',
  activeClassName = 'active',
}: ToggleSelectionProps<T>) {
  const isTablist = role === 'tablist';

  return (
    <nav className={className} role={role} aria-label={ariaLabel}>
      {items.map((item) => (
        <ToggleSelectionRow
          key={item.id}
          item={item}
          isTablist={isTablist}
          itemClassName={itemClassName}
          activeClassName={activeClassName}
        />
      ))}
    </nav>
  );
}
