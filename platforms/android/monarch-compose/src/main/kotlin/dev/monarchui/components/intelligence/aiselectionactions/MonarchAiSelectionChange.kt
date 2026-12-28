package dev.monarchui.components.intelligence.aiselectionactions

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi

/**
 * A suggested change to a passage, passed to accept, reject and undo.
 *
 * @param start where the passage started.
 * @param before the passage as it was.
 * @param after the suggested text.
 * @param result the whole text with the change made.
 * @param instruction what was asked for.
 */
@ExperimentalMonarchApi
@Immutable
public data class MonarchAiSelectionChange(
    val start: Int,
    val before: String,
    val after: String,
    val result: String,
    val instruction: String,
)
