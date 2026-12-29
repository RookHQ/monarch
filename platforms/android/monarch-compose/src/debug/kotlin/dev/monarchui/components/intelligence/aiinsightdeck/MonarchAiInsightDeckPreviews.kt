package dev.monarchui.components.intelligence.aiinsightdeck

import androidx.compose.runtime.Composable
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.charts.linechart.MonarchLineChartSeries
import dev.monarchui.internal.preview.MonarchPreviews
import dev.monarchui.internal.preview.PreviewFrame

@OptIn(ExperimentalMonarchApi::class)
@MonarchPreviews
@Composable
internal fun MonarchAiInsightDeckPreview() {
    PreviewFrame {
        MonarchAiInsightDeck(
            insights = listOf(
                MonarchAiInsight(
                    id = "returns",
                    text = "Returns are steady at 3% of orders.",
                    highlights = listOf("3%"),
                    figures = listOf(MonarchAiInsightFigure("Returned", "3%", change = 0.0)),
                    chart = MonarchAiInsightChart(
                        title = "Returned orders by week",
                        categories = listOf("3 Mar", "10 Mar", "17 Mar"),
                        series = listOf(MonarchLineChartSeries("a", "Returned", listOf(0.031, 0.029, 0.03))),
                    ),
                    question = "Which product is returned most?",
                    reason = "Compared returns with orders for each week.",
                ),
            ),
            onAsk = { _, _ -> },
            onDismiss = {},
        )
    }
}
