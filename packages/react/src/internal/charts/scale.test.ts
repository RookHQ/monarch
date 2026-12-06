import { describe, expect, it } from 'vitest';
import { createXFormatter } from './format.js';
import { estimateTextWidth, fitLabelIndices, labelIndices, niceTicks } from './scale.js';
import { chartColor, chartTint, defaultChartColor } from './palette.js';

describe('niceTicks', () => {
  it('gives evenly spaced ticks that cover the range', () => {
    expect(niceTicks(0, 100)).toEqual([0, 20, 40, 60, 80, 100]);
    const ticks = niceTicks(0.1, 0.7);
    expect(ticks[0]).toBeLessThanOrEqual(0.1);
    expect(ticks.at(-1)).toBeGreaterThanOrEqual(0.7);
    // Counted steps do not drift: every tick is a clean multiple.
    for (const t of ticks) expect(String(t).length).toBeLessThan(6);
  });

  it('ends when the step is below float precision at that magnitude', () => {
    const ticks = niceTicks(1e16, 1e16 + 2);
    expect(ticks.length).toBeGreaterThanOrEqual(2);
    expect(ticks.length).toBeLessThanOrEqual(1001);
  });

  it('falls back for values that are not finite and pads a flat range', () => {
    expect(niceTicks(Number.NaN, 1)).toEqual([0, 1]);
    expect(niceTicks(5, 5).length).toBeGreaterThan(1);
  });
});

describe('createXFormatter', () => {
  it('formats an unreadable date as a gap instead of throwing', () => {
    const format = createXFormatter('en-GB');
    expect(format(new Date(Number.NaN), 0)).toBe('');
    expect(format(new Date(Date.UTC(2026, 10, 4)), 0)).not.toBe('');
    expect(format(12.345, 0)).toBe('12.35');
  });
});

describe('fitLabelIndices', () => {
  /** Left and right edge of each shown label, anchored as the axis draws them. */
  const boxes = (positions: number[], labels: string[], shown: number[]) =>
    shown.map((i) => {
      const w = estimateTextWidth(labels[i] ?? '');
      const p = positions[i] ?? 0;
      if (i === 0) return [p, p + w] as const;
      if (i === positions.length - 1) return [p - w, p] as const;
      return [p - w / 2, p + w / 2] as const;
    });
  const overlaps = (b: ReturnType<typeof boxes>) =>
    b.some((box, k) => k > 0 && (b[k - 1]?.[1] ?? 0) > box[0]);

  // 30 daily points on a phone-width plot (about 300px), labelled "Nov 2" … "Dec 1".
  const days = Array.from({ length: 30 }, (_, i) => (i < 29 ? `Nov ${i + 2}` : 'Dec 1'));
  const even = days.map((_, i) => 40 + (i / 29) * 300);

  it('never lets the first labels touch at the start of a phone-width axis', () => {
    const shown = fitLabelIndices(even, days);
    expect(shown[0]).toBe(0);
    expect(overlaps(boxes(even, days, shown))).toBe(false);
  });

  it('the old even-spacing rule wrote over the start when labels are wide', () => {
    // Regression record: 72px spacing is not enough for a start-anchored "Nov 30, 2026".
    const long = days.map((d) => `${d}, 2026`);
    expect(overlaps(boxes(even, long, labelIndices(30, 300)))).toBe(true);
    expect(overlaps(boxes(even, long, fitLabelIndices(even, long)))).toBe(false);
  });

  it('measures uneven time spacing instead of assuming even steps', () => {
    // Two points a day apart, then a month gap: "Nov 2" and "Nov 3" would collide.
    const positions = [40, 50, 340];
    const labels = ['Nov 2', 'Nov 3', 'Dec 2'];
    const shown = fitLabelIndices(positions, labels);
    expect(shown).toEqual([0, 2]);
  });

  it('labels the last point when it fits and keeps a single label when nothing else fits', () => {
    expect(fitLabelIndices([0, 400], ['Jan', 'Dec'])).toEqual([0, 1]);
    expect(fitLabelIndices([0, 10], ['January', 'December'])).toEqual([0]);
    expect(fitLabelIndices([], [])).toEqual([]);
  });
});

describe('chart palette', () => {
  it('keeps the data palette as the default order', () => {
    expect([0, 1, 2, 3, 4, 5].map((i) => defaultChartColor(i))).toEqual([1, 2, 3, 4, 5, 'neutral']);
  });

  it('puts the product accent first when asked, then the data palette', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map((i) => defaultChartColor(i, 'accent-first'))).toEqual([
      'accent',
      1,
      2,
      3,
      4,
      5,
      'neutral',
    ]);
  });

  it("paints the accent with the contrast-checked accent series token and Monarch's accent tint", () => {
    expect(chartColor('accent')).toContain('var(--mn-color-data-accent');
    expect(chartTint('accent')).toBe('var(--mn-color-accent-subtle)');
    expect(chartTint(1)).toBeUndefined();
    expect(chartColor('accent')).not.toMatch(/gradient/);
  });
});
