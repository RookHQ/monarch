import type { SVGProps } from 'react';

const base = {
  width: 16,
  height: 16,
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
} as const;

type P = SVGProps<SVGSVGElement>;

/** A trigger without an icon of its own. */
export const BoltGlyph = (p: P) => (
  <svg {...base} {...p}>
    <path d="M8.75 1.75 3.5 9h4l-.75 5.25L12.5 7H8l.75-5.25Z" />
  </svg>
);
/** An action without an icon of its own. */
export const ActionGlyph = (p: P) => (
  <svg {...base} {...p}>
    <path d="M2.75 8h10.5M9 3.75 13.25 8 9 12.25" />
  </svg>
);
/** One way in, two ways out. Turned to point down, the way the flow runs. */
export const BranchGlyph = (p: P) => (
  <svg {...base} {...p}>
    <path d="M8 2.25v3.5M8 5.75c0 2.5-4.25 2-4.25 5M8 5.75c0 2.5 4.25 2 4.25 5" />
    <path d="m2 9.75 1.75 2L5.5 9.75M10.5 9.75l1.75 2 1.75-2" />
  </svg>
);
export const GripGlyph = (p: P) => (
  <svg {...base} fill="currentColor" stroke="none" {...p}>
    {[4, 8, 12].map((y) => (
      <g key={y}>
        <circle cx={6} cy={y} r={1.1} />
        <circle cx={10} cy={y} r={1.1} />
      </g>
    ))}
  </svg>
);
export const MinusGlyph = (p: P) => (
  <svg {...base} {...p}>
    <path d="M3.5 8h9" />
  </svg>
);
export const FitGlyph = (p: P) => (
  <svg {...base} {...p}>
    <path d="M2.75 6V2.75H6M10 2.75h3.25V6M13.25 10v3.25H10M6 13.25H2.75V10" />
  </svg>
);
