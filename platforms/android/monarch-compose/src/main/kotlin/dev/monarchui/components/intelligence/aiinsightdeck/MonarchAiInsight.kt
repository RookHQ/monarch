package dev.monarchui.components.intelligence.aiinsightdeck

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.intelligence.aisourcelist.MonarchAiSourceListItem

/**
 * One insight of `MonarchAiInsightDeck`.
 *
 * @param id unique within the deck.
 * @param text the insight in one sentence.
 * @param highlights pieces of [text] that stand out, such as "61%".
 * @param figures one to three key figures.
 * @param chart a small chart of the figures.
 * @param question one question the person may want to ask next.
 * @param reason how the assistant came to this, shown when the person asks.
 * @param sources what it is based on, shown with the reason.
 */
@ExperimentalMonarchApi
@Immutable
public data class MonarchAiInsight(
    val id: String,
    val text: String,
    val highlights: List<String> = emptyList(),
    val figures: List<MonarchAiInsightFigure> = emptyList(),
    val chart: MonarchAiInsightChart? = null,
    val question: String? = null,
    val reason: String? = null,
    val sources: List<MonarchAiSourceListItem> = emptyList(),
)
