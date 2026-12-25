package dev.monarchui.components.intelligence.aiflow

import androidx.compose.runtime.Immutable
import dev.monarchui.components.workflow.conditioneditor.MonarchConditionField
import dev.monarchui.ExperimentalMonarchApi

/**
 * What an automation can be made of.
 *
 * @param triggers what can start one.
 * @param actions what one can do.
 * @param fields what a condition can test; without fields, conditions are not offered.
 */
@ExperimentalMonarchApi
@Immutable
public data class MonarchAiAutomationCatalog(
    val triggers: List<MonarchAiAutomationBlock>,
    val actions: List<MonarchAiAutomationBlock>,
    val fields: List<MonarchConditionField> = emptyList(),
)
