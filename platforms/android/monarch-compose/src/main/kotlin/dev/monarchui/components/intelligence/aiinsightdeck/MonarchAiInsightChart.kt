package dev.monarchui.components.intelligence.aiinsightdeck

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.charts.linechart.MonarchLineChartCurve
import dev.monarchui.components.charts.linechart.MonarchLineChartSeries
import dev.monarchui.components.charts.linechart.MonarchLineChartVariant

/**
 * The line or area chart of an insight.
 *
 * @param title what the chart shows; it names the chart and its table.
 * @param categories the x labels, in order.
 * @param series the lines.
 * @param xTitle the name of the x values in the table.
 * @param variant lines or areas.
 * @param curve straight or smooth lines.
 * @param valueRange a fixed y range.
 * @param includeZero whether the y axis starts at zero.
 * @param formatValue writes a value for the axis, the table and the words.
 */
@ExperimentalMonarchApi
@Immutable
public data class MonarchAiInsightChart(
    val title: String,
    val categories: List<String>,
    val series: List<MonarchLineChartSeries>,
    val xTitle: String? = null,
    val variant: MonarchLineChartVariant = MonarchLineChartVariant.Line,
    val curve: MonarchLineChartCurve = MonarchLineChartCurve.Linear,
    val valueRange: ClosedFloatingPointRange<Double>? = null,
    val includeZero: Boolean = true,
    val formatValue: ((Double) -> String)? = null,
)
