'use client';

import { useEffect, type RefObject } from 'react';

/**
 * How the space the on-screen keyboard covers is measured:
 * - `viewport`: from the bottom of the layout viewport (an element fixed to it).
 * - `box`: from the element's own bottom edge (an element in the page flow
 *   that answers with padding, which does not move that edge).
 * - `shift`: like `box`, for an element that answers by moving up
 *   (`translate`), so the move is taken back out of the measurement.
 */
export type KeyboardInsetMode = 'viewport' | 'box' | 'shift';

/** The custom property the inset is written to, in CSS pixels. */
export const KEYBOARD_INSET_VAR = '--mn-keyboard-inset';

/**
 * Keeps an element clear of the on-screen keyboard. Browsers that draw the
 * keyboard over the page (iOS Safari, and Android Chrome in some modes) do not
 * resize the layout, so a composer at the bottom ends up behind it. This reads
 * `window.visualViewport`, writes how much of the element is covered to
 * `--mn-keyboard-inset` on it and sets `data-keyboard` while that is more than
 * zero; the stylesheet turns it into padding, an offset or a move. Without
 * `visualViewport` (old browsers, the server) it does nothing, and a pinch
 * zoom, which also shrinks the visual viewport, is ignored.
 */
export function useKeyboardInset(
  ref: RefObject<HTMLElement | null>,
  options: { enabled?: boolean | undefined; mode?: KeyboardInsetMode | undefined } = {},
): void {
  const { enabled = true, mode = 'viewport' } = options;
  useEffect(() => {
    const el = ref.current;
    const viewport = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!enabled || !el || !viewport) return;
    let frame = 0;
    let applied = 0;
    const measure = () => {
      frame = 0;
      const visibleBottom = viewport.offsetTop + viewport.height;
      let inset = 0;
      if (viewport.scale <= 1.01) {
        if (mode === 'viewport') inset = window.innerHeight - visibleBottom;
        else {
          const bottom = el.getBoundingClientRect().bottom + (mode === 'shift' ? applied : 0);
          // Never more than the keyboard itself: an element that runs past the window
          // (lower on the page, or not scrolled to yet) is not covered by one.
          inset = Math.min(bottom, window.innerHeight) - visibleBottom;
        }
      }
      inset = Math.max(0, Math.round(inset));
      if (inset === applied) return;
      applied = inset;
      if (inset > 0) {
        el.style.setProperty(KEYBOARD_INSET_VAR, `${inset}px`);
        el.setAttribute('data-keyboard', '');
      } else {
        el.style.removeProperty(KEYBOARD_INSET_VAR);
        el.removeAttribute('data-keyboard');
      }
    };
    const schedule = () => {
      if (frame) return;
      frame =
        typeof requestAnimationFrame === 'function'
          ? requestAnimationFrame(measure)
          : (setTimeout(measure, 16) as unknown as number);
    };
    viewport.addEventListener('resize', schedule);
    viewport.addEventListener('scroll', schedule);
    measure();
    return () => {
      viewport.removeEventListener('resize', schedule);
      viewport.removeEventListener('scroll', schedule);
      if (frame) {
        if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
        else clearTimeout(frame);
      }
      el.style.removeProperty(KEYBOARD_INSET_VAR);
      el.removeAttribute('data-keyboard');
    };
  }, [ref, enabled, mode]);
}
