import { useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * Motion helpers for the transitions.dev recipes (feature 17). The CSS lives in index.css; these hooks do the
 * small JavaScript part of each recipe the React way.
 */

/** Restarts a CSS animation: remove the class, force a reflow, add it again. */
export function replayClass(el: HTMLElement, className: string): void {
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
}

/** Error state shake (transitions.dev 12): shakes the element once whenever `key` changes to a new value. */
export function useShake<T extends HTMLElement>(key: unknown) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !key) return;
    replayClass(el, "is-shaking");
    const done = () => el.classList.remove("is-shaking");
    el.addEventListener("animationend", done, { once: true });
    return () => el.removeEventListener("animationend", done);
  }, [key]);
  return ref;
}

/** Puts the pill under the item marked `data-active="true"`. Without `animate` it snaps there. */
export function placePill(group: HTMLElement | null, pill: HTMLElement | null, animate: boolean): void {
  const target = group?.querySelector<HTMLElement>('[data-active="true"]');
  if (!pill || !target) return;
  const set = () => {
    pill.style.transform = `translateX(${target.offsetLeft}px)`;
    pill.style.width = `${target.offsetWidth}px`;
  };
  if (animate) {
    set();
    return;
  }
  const previous = pill.style.transition;
  pill.style.transition = "none";
  set();
  void pill.offsetWidth;
  pill.style.transition = previous;
}

/**
 * Tabs sliding (transitions.dev 16): the pill slides to the active item when `active` changes. The first
 * position and any resize snap without a transition, so the pill never slides in from the left edge.
 */
export function useSlidingPill<G extends HTMLElement>(active: unknown) {
  const group = useRef<G>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);
  useLayoutEffect(() => {
    placePill(group.current, pill.current, placed.current);
    placed.current = true;
  }, [active]);
  useEffect(() => {
    const box = group.current;
    if (!box || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => placePill(box, pill.current, false));
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  return { group, pill };
}

/** A timing from :root in index.css, in milliseconds. The build may rewrite "300ms" as ".3s", so read both units. */
export function cssMs(name: string, fallback: number): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const value = parseFloat(raw);
  if (!Number.isFinite(value)) return fallback;
  return raw.endsWith("ms") ? value : raw.endsWith("s") ? value * 1000 : value;
}

/**
 * Button loading (transitions.dev 40): true while the spinner should show. It waits --loading-btn-delay, so a
 * quick save never flashes a spinner, and once shown it stays at least --loading-btn-min.
 */
export function useSpinner(loading: boolean): boolean {
  const [shown, setShown] = useState(false);
  const shownAt = useRef<number | null>(null);
  useEffect(() => {
    if (loading) {
      const timer = setTimeout(() => {
        shownAt.current = performance.now();
        setShown(true);
      }, cssMs("--loading-btn-delay", 300));
      return () => clearTimeout(timer);
    }
    if (shownAt.current === null) return;
    const left = cssMs("--loading-btn-min", 500) - (performance.now() - shownAt.current);
    const timer = setTimeout(() => {
      shownAt.current = null;
      setShown(false);
    }, Math.max(0, left));
    return () => clearTimeout(timer);
  }, [loading]);
  return shown;
}
