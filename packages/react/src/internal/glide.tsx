import { useEffect, useRef, type RefObject } from 'react';

/**
 * One hover fill that glides between the rows of a list instead of a fill that
 * blinks on and off under the pointer. The container must be positioned and hold
 * the element from `<Glide>`; rows are matched with `selector`. While the fill is
 * in use the container carries `data-glide`, so the rows' own hover fill can step
 * back; without a mouse, on the server and before hydration they keep it.
 *
 * It writes to the element directly: moving the pointer never re-renders the list.
 */
export function useGlide<T extends HTMLElement>(selector: string): RefObject<T | null> {
  const container = useRef<T | null>(null);
  useEffect(() => {
    const root = container.current;
    const fill = root?.querySelector<HTMLElement>(':scope > [data-glide-fill]');
    if (!root || !fill) return;
    let current: Element | null = null;
    const hide = () => {
      current = null;
      delete root.dataset.glide;
    };
    const over = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const row = event.target instanceof Element ? event.target.closest(selector) : null;
      if (!row || !root.contains(row)) {
        hide();
        return;
      }
      if (row === current) return;
      const first = current === null;
      current = row;
      const box = row.getBoundingClientRect();
      const base = root.getBoundingClientRect();
      // The fill starts at the inline-start edge, so measure from there.
      const rtl = getComputedStyle(root).direction === 'rtl';
      const x =
        (rtl
          ? box.right - base.right + (root.offsetWidth - root.clientWidth - root.clientLeft)
          : box.left - base.left - root.clientLeft) + root.scrollLeft;
      const y = box.top - base.top - root.clientTop + root.scrollTop;
      // Coming in from outside, the fill appears in place; between rows it glides.
      if (first) fill.style.transition = 'none';
      fill.style.inlineSize = `${box.width}px`;
      fill.style.blockSize = `${box.height}px`;
      fill.style.transform = `translate(${x}px, ${y}px)`;
      if (first) {
        void fill.offsetWidth;
        fill.style.transition = '';
      }
      root.dataset.glide = '';
    };
    root.addEventListener('pointerover', over);
    root.addEventListener('pointerleave', hide);
    return () => {
      root.removeEventListener('pointerover', over);
      root.removeEventListener('pointerleave', hide);
    };
  }, [selector]);
  return container;
}

/** The fill of `useGlide`. Decorative; style it with `className`. */
export function Glide({ className }: { className: string }) {
  return <span className={className} data-glide-fill="" aria-hidden />;
}
