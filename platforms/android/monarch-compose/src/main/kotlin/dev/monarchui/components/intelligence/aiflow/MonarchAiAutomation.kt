package dev.monarchui.components.intelligence.aiflow

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi

/**
 * An automation as data: one trigger, then steps, some of them conditions with
 * two branches. MonarchAiFlow draws it as a flow and
 * MonarchAiAutomationSentence writes it as a sentence; both read and return the
 * same value, so an app stores one thing.
 *
 * @param trigger what starts it.
 * @param steps in order; steps after a condition run whichever branch was taken.
 * @param enabled whether it is turned on.
 */
@ExperimentalMonarchApi
@Immutable
public data class MonarchAiAutomation(
    val trigger: MonarchAiAutomationTrigger? = null,
    val steps: List<MonarchAiAutomationStep> = emptyList(),
    val enabled: Boolean = false,
)
