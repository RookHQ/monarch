package dev.monarchui.components.intelligence.aiflow

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi

/**
 * How one step of a run went.
 *
 * @param state where the step is.
 * @param detail what it did, or why it failed, in plain words.
 * @param duration how long it took, already formatted.
 */
@ExperimentalMonarchApi
@Immutable
public data class MonarchAiAutomationStepRun(
    val state: State,
    val detail: String? = null,
    val duration: String? = null,
) {
    /** Where a step is in a run. */
    public enum class State { Waiting, Running, Done, Failed, Skipped }
}
