import { useId } from 'react';

/*
 * The Monarch symbol: a trefoil knot, one continuous band through three lobes, drawn from its
 * equation on a 96-unit square. The weave is cut with a mask, not painted, so the mark works on
 * any ground.
 */
const STEPS = 900;
const POINTS = Array.from({ length: STEPS }, (_, i) => {
  const t = (i / STEPS) * 2 * Math.PI;
  const x = 48 + 15 * (Math.sin(t) + 1.6 * Math.sin(2 * t));
  const y = 50 + 15 * (Math.cos(t) - 1.6 * Math.cos(2 * t));
  return `${x.toFixed(2)} ${y.toFixed(2)}`;
});
const LOOP = `M${POINTS.join('L')}Z`;
/** Where the band passes over itself, as indices into `POINTS`. */
const CROSSINGS = [570, 270, 870];
const strand = (middle: number, reach: number) =>
  `M${Array.from({ length: 2 * reach + 1 }, (_, i) => POINTS[(middle - reach + i + STEPS) % STEPS]).join('L')}`;
const OVER = CROSSINGS.map((at) => strand(at, 60)).join('');
const GAPS = CROSSINGS.map((at) => strand(at, 34)).join('');

export function MonarchMark({
  animated = false,
  className,
}: {
  /** Reveals the mark on first paint, with opacity and scale only (static under reduced motion). */
  animated?: boolean;
  className?: string;
}) {
  const weave = useId();
  return (
    <svg
      viewBox="8.6 6.75 78.8 72.65"
      className={
        [className, animated ? 'docs-mark-draw' : null].filter(Boolean).join(' ') || undefined
      }
      aria-hidden
      focusable="false"
    >
      <mask id={weave} maskUnits="userSpaceOnUse" x="0" y="0" width="96" height="96">
        <rect width="96" height="96" fill="white" />
        <path
          d={GAPS}
          fill="none"
          stroke="black"
          strokeWidth={14.1}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </mask>
      <g fill="none" stroke="currentColor" strokeWidth={8.5} strokeLinejoin="round">
        <path d={LOOP} mask={`url(#${weave})`} />
        <path d={OVER} />
      </g>
    </svg>
  );
}

/** The mark plus "Monarch", the site's wordmark. */
export function Wordmark() {
  return (
    <span className="docs-wordmark">
      <MonarchMark className="docs-wordmark__mark" />
      <span className="docs-wordmark__name">Monarch</span>
    </span>
  );
}
