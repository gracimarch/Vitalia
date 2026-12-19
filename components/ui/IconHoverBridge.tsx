'use client';

import { useEffect } from 'react';

/**
 * Animated icons only start their animation when the icon itself is hovered.
 * This bridge makes hover targets behave like a group: when the pointer enters
 * an interactive element (link, button, etc.) or a tight text + icon flex
 * group, every animated icon inside it plays its hover animation too.
 *
 * Icons still work on their own when there is no larger hover group.
 */

const GROUP_SELECTOR = [
  '[data-icon-hover-group]',
  'a[href]',
  'button',
  '[role="button"]',
  '[role="menuitem"]',
  '[role="tab"]',
  'summary',
  'label',
].join(',');

const ICON_WRAPPER_CLASSES = ['inline-flex', 'items-center', 'justify-center'];

function isAnimatedIconWrapper(element: Element | null): element is HTMLElement {
  if (!(element instanceof HTMLElement)) return false;
  return ICON_WRAPPER_CLASSES.every((className) =>
    element.classList.contains(className),
  );
}

function findAnimatedIcons(root: Element): HTMLElement[] {
  const wrappers = new Set<HTMLElement>();

  root.querySelectorAll('svg').forEach((svg) => {
    const wrapper = svg.parentElement;
    if (isAnimatedIconWrapper(wrapper)) wrappers.add(wrapper);
  });

  return [...wrappers];
}

/**
 * Finds the smallest element that groups the hovered node with its icon.
 * Interactive elements and explicit `[data-icon-hover-group]` containers match
 * natively via `Element.closest()` without triggering `getComputedStyle()`.
 */
function findHoverGroup(target: Element): Element | null {
  if (target === document.body) return null;
  return target.closest(GROUP_SELECTOR);
}

function dispatchHoverEvent(
  icon: HTMLElement,
  type: 'mouseover' | 'mouseout',
  relatedTarget: Element,
) {
  icon.dispatchEvent(
    new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      composed: true,
      view: window,
      relatedTarget,
    }),
  );
}

export default function IconHoverBridge() {
  useEffect(() => {
    let activeGroup: Element | null = null;
    let activeIcons: HTMLElement[] = [];

    const stop = () => {
      const group = activeGroup;
      activeIcons.forEach((icon) => {
        if (group && icon.isConnected) {
          dispatchHoverEvent(icon, 'mouseout', group);
        }
      });
      activeIcons = [];
      activeGroup = null;
    };

    const start = (group: Element) => {
      activeGroup = group;
      activeIcons = findAnimatedIcons(group);
      activeIcons.forEach((icon) => dispatchHoverEvent(icon, 'mouseover', group));
    };

    const handleOver = (event: MouseEvent) => {
      // Ignore the synthetic events dispatched above.
      if (!event.isTrusted) return;

      const target = event.target;
      if (!(target instanceof Element)) return;

      const group = findHoverGroup(target);
      if (group === activeGroup) return;

      stop();
      if (group) start(group);
    };

    const handleOut = (event: MouseEvent) => {
      if (!event.isTrusted || !activeGroup) return;

      const related = event.relatedTarget;
      if (related instanceof Node && activeGroup.contains(related)) return;

      stop();
    };

    document.addEventListener('mouseover', handleOver);
    document.addEventListener('mouseout', handleOut);

    return () => {
      document.removeEventListener('mouseover', handleOver);
      document.removeEventListener('mouseout', handleOut);
      stop();
    };
  }, []);

  return null;
}
