/**
 * Series colours. Charts only ever use the categorical data tokens
 * (`--mn-color-data-1` … `-5`, contrast-checked per theme in
 * @rookcom/monarch-tokens), the product accent (`--mn-color-data-accent`) and
 * one neutral for "Other" or comparison series. Status colours (danger,
 * success, warning) are never series colours.
 */

/**
 * A palette slot (1–5), `accent` for the product's own accent, or `neutral`
 * for "Other", totals or a comparison period.
 */
export type ChartColor = 1 | 2 | 3 | 4 | 5 | 'accent' | 'neutral';

/**
 * How series without a `color` are coloured. `data` (default): slots 1–5 in
 * order. `accent-first`: the first series takes the product accent, the next
 * ones slots 1–5, so a chart's lead series matches the rest of the product.
 */
export type ChartPalette = 'data' | 'accent-first';

export const CHART_PALETTE_SIZE = 5;

/** The CSS colour for a slot: always a Monarch token. */
export function chartColor(color: ChartColor): string {
  if (color === 'neutral') return 'var(--mn-color-text-subtle)';
  if (color === 'accent') return 'var(--mn-color-data-accent, var(--mn-color-accent-solid))';
  return `var(--mn-color-data-${color})`;
}

/**
 * The tint an area or band in this colour is filled with. The accent uses
 * Monarch's own accent tint (`--mn-color-accent-subtle`); other slots are
 * tinted by the stylesheet's fill opacity.
 */
export function chartTint(color: ChartColor): string | undefined {
  return color === 'accent' ? 'var(--mn-color-accent-subtle)' : undefined;
}

/**
 * The default slot for the series at `index`: slots are assigned in order and
 * never cycled. A series past the palette gets `neutral`; fold it into
 * "Other" or split the chart instead.
 */
export function defaultChartColor(index: number, palette: ChartPalette = 'data'): ChartColor {
  if (palette === 'accent-first') {
    if (index === 0) return 'accent';
    return index <= CHART_PALETTE_SIZE ? (index as ChartColor) : 'neutral';
  }
  return index < CHART_PALETTE_SIZE ? ((index + 1) as ChartColor) : 'neutral';
}
