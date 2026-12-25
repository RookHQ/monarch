package dev.monarchui.components.intelligence.aiflow

import androidx.compose.runtime.Immutable
import dev.monarchui.components.workflow.conditioneditor.MonarchCondition
import dev.monarchui.components.workflow.conditioneditor.MonarchConditionMatch
import dev.monarchui.ExperimentalMonarchApi

/** A step of an automation. */
@ExperimentalMonarchApi
@Immutable
public sealed interface MonarchAiAutomationStep {
    /** A stable id. */
    public val id: String

    /** Something the automation does. */
    public data class Action(
        override val id: String,
        val type: String,
        val params: Map<String, String> = emptyMap(),
    ) : MonarchAiAutomationStep

    /** A fork: [then] when the conditions hold, [otherwise] when they do not. */
    public data class Condition(
        override val id: String,
        val match: MonarchConditionMatch = MonarchConditionMatch.All,
        val conditions: List<MonarchCondition> = emptyList(),
        val then: List<MonarchAiAutomationStep> = emptyList(),
        val otherwise: List<MonarchAiAutomationStep> = emptyList(),
    ) : MonarchAiAutomationStep
}
