@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aiselectionactions

import dev.monarchui.ExperimentalMonarchApi

/** The passage a phase is about. */
internal data class AiSelectionPassage(val start: Int, val text: String) {
    val end: Int get() = start + text.length
}

/** Where the person is with the assistant. */
internal sealed interface AiSelectionPhase {
    data object Idle : AiSelectionPhase

    data class Working(val passage: AiSelectionPassage, val ask: MonarchAiSelectionRequest, val label: String) :
        AiSelectionPhase

    data class Failed(val passage: AiSelectionPassage?, val ask: Working?, val text: String) : AiSelectionPhase

    data class Answer(val passage: AiSelectionPassage, val ask: Working, val text: String) : AiSelectionPhase

    data class Proposal(val passage: AiSelectionPassage, val ask: Working, val change: MonarchAiSelectionChange) :
        AiSelectionPhase

    data class Accepted(val passage: AiSelectionPassage, val change: MonarchAiSelectionChange) : AiSelectionPhase
}
