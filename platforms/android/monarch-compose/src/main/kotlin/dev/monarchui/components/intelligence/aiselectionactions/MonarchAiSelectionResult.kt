package dev.monarchui.components.intelligence.aiselectionactions

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi

/** What came back. */
@ExperimentalMonarchApi
@Immutable
public sealed interface MonarchAiSelectionResult {
    /** New text for the passage, shown as a suggestion. */
    public data class Replacement(val text: String) : MonarchAiSelectionResult

    /** Words that change nothing, such as an explanation. */
    public data class Answer(val text: String) : MonarchAiSelectionResult
}
