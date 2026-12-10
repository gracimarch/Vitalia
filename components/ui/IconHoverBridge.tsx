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

function isFlexContainer(element: Element): boolean {
  const { display } = getComputedStyle(element);
  return display === 'flex' || display === 'inline-flex';
}

/**
 * Finds the smallest element that groups the hovered node with its icon.
 * Interactive elements win as soon as they are reached; text + icon spans are
 * detected when they are a flex/inline-flex container with a single icon.
 */
function findHoverGroup(target: Element): Element | null {
  for (let element: Element | null = target; element; element = element.parentElement) {
    if (element === document.body) break;
    if (element.matches(GROUP_SELECTOR)) return element;

    // The icon wrapper is not the group we want: continue upwards so an icon
    // nested in a text + icon span keeps using that span as its group.
    if (isAnimatedIconWrapper(element)) continue;

    if (isFlexContainer(element) && findAnimatedIcons(element).length === 1) {
      return element;
    }
  }

  return null;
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
