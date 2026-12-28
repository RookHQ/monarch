package dev.monarchui.sample.sections.intelligence

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.charts.linechart.MonarchLineChartSeries
import dev.monarchui.components.intelligence.aiinsightdeck.MonarchAiInsight
import dev.monarchui.components.intelligence.aiinsightdeck.MonarchAiInsightChart
import dev.monarchui.components.intelligence.aiinsightdeck.MonarchAiInsightDeck
import dev.monarchui.components.intelligence.aiinsightdeck.MonarchAiInsightFigure
import dev.monarchui.sample.CataloguePage

private val Weeks = listOf("3 Mar", "10 Mar", "17 Mar", "24 Mar", "31 Mar", "7 Apr", "14 Apr", "21 Apr")

@Suppress("MagicNumber") // Demo data.
private val Hours = listOf(3.4, 3.6, 3.1, 2.9, 2.8, 2.4, 2.3, 2.1)

/** The catalogue page of AiInsightDeck. */
object MonarchAiInsightDeckSection : CataloguePage {
    override val title = "AiInsightDeck"

    @OptIn(ExperimentalMonarchApi::class)
    @Composable
    override fun Content() {
        var insights by remember {
            mutableStateOf(
                listOf(
                    MonarchAiInsight(
                        id = "reply",
                        text = "First replies take 2.1 hours, the fastest since the year began.",
                        highlights = listOf("2.1 hours"),
                        figures = listOf(MonarchAiInsightFigure("First reply", "2.1 h")),
                        chart = MonarchAiInsightChart(
                            title = "Hours to first reply by week",
                            categories = Weeks,
                            series = listOf(MonarchLineChartSeries("a", "First reply", Hours)),
                        ),
                        question = "Which team changed the most?",
                        reason = "Measured from the moment a message arrives to the first answer from a person.",
                    ),
                    MonarchAiInsight(id = "returns", text = "Returns are steady at 3% of orders."),
                ),
            )
        }
        MonarchAiInsightDeck(
            insights = insights,
            onAsk = { _, _ -> },
            onDismiss = { gone -> insights = insights.filterNot { it.id == gone.id } },
        )
    }
}
