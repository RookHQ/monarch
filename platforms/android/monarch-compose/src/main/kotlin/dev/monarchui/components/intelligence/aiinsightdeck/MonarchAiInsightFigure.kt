package dev.monarchui.components.intelligence.aiinsightdeck

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.charts.deltaindicator.MonarchDeltaIndicatorGoodDirection

/**
 * A key figure under the sentence, with an optional change.
 *
 * @param label what the figure is.
 * @param value the figure as text, already formatted, such as "61%".
 * @param change the change beside it; its direction is read out, never colour alone.
 * @param changeText the change as text, such as "13 pt"; `null` shows [change] as a percentage.
 * @param comparison what the change is compared with.
 * @param goodDirection whether up or down is good, or neither.
 */
@ExperimentalMonarchApi
@Immutable
public data class MonarchAiInsightFigure(
    val label: String,
    val value: String,
    val change: Double? = null,
    val changeText: String? = null,
    val comparison: String? = null,
    val goodDirection: MonarchDeltaIndicatorGoodDirection = MonarchDeltaIndicatorGoodDirection.Up,
)
