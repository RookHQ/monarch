package dev.monarchui.components.intelligence.aiflow

import androidx.compose.runtime.Immutable
import dev.monarchui.ExperimentalMonarchApi

/**
 * Something still missing from an automation.
 *
 * @param kind what is missing.
 * @param stepId the step it is about; `null` for a missing trigger or no steps.
 * @param paramId the part of the step, when one is.
 */
@ExperimentalMonarchApi
@Immutable
public data class MonarchAiAutomationProblem(
    val kind: Kind,
    val stepId: String? = null,
    val paramId: String? = null,
) {
    /** What is missing. */
    public enum class Kind { Trigger, Steps, Unknown, Param, Condition }
}
