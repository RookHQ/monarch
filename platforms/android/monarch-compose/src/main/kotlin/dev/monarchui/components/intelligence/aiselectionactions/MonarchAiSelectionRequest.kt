package dev.monarchui.components.intelligence.aiselectionactions

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi

/**
 * What is asked about a passage.
 *
 * @param text the whole text.
 * @param selection the selected passage.
 * @param start where the passage starts in [text].
 * @param end where it ends.
 * @param instruction what to do with it.
 * @param action the quick action, or `null` when the person typed.
 */
@ExperimentalMonarchApi
@Immutable
public data class MonarchAiSelectionRequest(
    val text: String,
    val selection: String,
    val start: Int,
    val end: Int,
    val instruction: String,
    val action: MonarchAiSelectionAction?,
)
