package dev.monarchui.components.charts.chartlegend

/**
 * How a chart colours the series that have no colour of their own, by position.
 */
public enum class MonarchChartPalette {
    /** The data colours in order, then neutral. The default. */
    Data,

    /**
     * The product accent first, then the data colours in order, so a chart's lead series matches the rest of
     * the product.
     */
    AccentFirst,
}
