@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aiflow

import android.content.res.Resources
import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.R
import dev.monarchui.components.workflow.conditioneditor.MonarchConditionOperator

/** The strings of a MonarchAiFlow: each override from [labels], or the built-in resource. */
internal class AiFlowWords(private val labels: MonarchAiFlowLabels, private val resources: Resources) {
    private fun string(override: String?, id: Int): String = override ?: resources.getString(id)

    val label get() = string(labels.label, R.string.monarch_aiflow_label)
    val trigger get() = string(labels.trigger, R.string.monarch_aiflow_trigger)
    val action get() = string(labels.action, R.string.monarch_aiflow_action)
    val chooseTrigger get() = string(labels.chooseTrigger, R.string.monarch_aiflow_choose_trigger)
    val noTrigger get() = string(labels.noTrigger, R.string.monarch_aiflow_no_trigger)
    val ifWord get() = resources.getString(R.string.monarch_aiflow_if)
    val condition get() = string(labels.condition, R.string.monarch_aiflow_condition)
    val then get() = string(labels.then, R.string.monarch_aiflow_then)
    val otherwise get() = string(labels.otherwise, R.string.monarch_aiflow_otherwise)
    val emptyBranch get() = string(labels.emptyBranch, R.string.monarch_aiflow_empty_branch)
    val noConditions get() = string(labels.noConditions, R.string.monarch_aiflow_no_conditions)
    val unknown get() = string(labels.unknown, R.string.monarch_aiflow_unknown)
    val add get() = string(labels.add, R.string.monarch_aiflow_add)
    val moveUp get() = string(labels.moveUp, R.string.monarch_aiflow_move_up)
    val moveDown get() = string(labels.moveDown, R.string.monarch_aiflow_move_down)
    val remove get() = string(labels.remove, R.string.monarch_aiflow_remove)
    val triggerField get() = string(labels.triggerField, R.string.monarch_aiflow_trigger_field)
    val choose get() = string(labels.choose, R.string.monarch_aiflow_choose)
    val undo get() = string(labels.undo, R.string.monarch_aiflow_undo)
    val restored get() = string(labels.restored, R.string.monarch_aiflow_restored)
    val loading get() = string(labels.loading, R.string.monarch_aiflow_loading)
    val failed get() = string(labels.failed, R.string.monarch_aiflow_failed)
    val retry get() = string(labels.retry, R.string.monarch_aiflow_retry)

    fun missing(names: String) =
        labels.missing?.invoke(names) ?: resources.getString(R.string.monarch_aiflow_missing, names)

    fun addAfter(step: String) =
        labels.addAfter?.invoke(step) ?: resources.getString(R.string.monarch_aiflow_add_after, step)

    fun options(step: String) =
        labels.options?.invoke(step) ?: resources.getString(R.string.monarch_aiflow_options, step)

    fun removed(step: String) =
        labels.removed?.invoke(step) ?: resources.getString(R.string.monarch_aiflow_removed, step)

    fun moved(step: String, position: Int, count: Int, branch: String?): String =
        labels.moved?.invoke(step, position, count, branch) ?: if (branch == null) {
            resources.getString(R.string.monarch_aiflow_moved, step, position, count)
        } else {
            resources.getString(R.string.monarch_aiflow_moved_branch, step, position, count, branch)
        }

    fun state(state: MonarchAiAutomationStepRun.State): String = labels.states[state] ?: resources.getString(
        when (state) {
            MonarchAiAutomationStepRun.State.Waiting -> R.string.monarch_aiflow_waiting
            MonarchAiAutomationStepRun.State.Running -> R.string.monarch_aiflow_running
            MonarchAiAutomationStepRun.State.Done -> R.string.monarch_aiflow_done
            MonarchAiAutomationStepRun.State.Failed -> R.string.monarch_aiflow_failed_state
            MonarchAiAutomationStepRun.State.Skipped -> R.string.monarch_aiflow_skipped
        },
    )

    /** The comparisons in the words of the condition editor. */
    fun automation(): MonarchAiAutomationWords = MonarchAiAutomationWords(
        operators = MonarchConditionOperator.entries.associate { it.name to resources.getString(operator(it)) },
    )

    @Suppress("CyclomaticComplexMethod") // One resource per operator.
    private fun operator(operator: MonarchConditionOperator): Int = when (operator) {
        MonarchConditionOperator.Eq -> R.string.monarch_conditioneditor_op_eq
        MonarchConditionOperator.Neq -> R.string.monarch_conditioneditor_op_neq
        MonarchConditionOperator.In -> R.string.monarch_conditioneditor_op_in
        MonarchConditionOperator.Nin -> R.string.monarch_conditioneditor_op_nin
        MonarchConditionOperator.Contains -> R.string.monarch_conditioneditor_op_contains
        MonarchConditionOperator.NotContains -> R.string.monarch_conditioneditor_op_not_contains
        MonarchConditionOperator.Gt -> R.string.monarch_conditioneditor_op_gt
        MonarchConditionOperator.Gte -> R.string.monarch_conditioneditor_op_gte
        MonarchConditionOperator.Lt -> R.string.monarch_conditioneditor_op_lt
        MonarchConditionOperator.Lte -> R.string.monarch_conditioneditor_op_lte
        MonarchConditionOperator.Before -> R.string.monarch_conditioneditor_op_before
        MonarchConditionOperator.After -> R.string.monarch_conditioneditor_op_after
        MonarchConditionOperator.IsTrue -> R.string.monarch_conditioneditor_op_is_true
        MonarchConditionOperator.IsFalse -> R.string.monarch_conditioneditor_op_is_false
        MonarchConditionOperator.IsEmpty -> R.string.monarch_conditioneditor_op_is_empty
        MonarchConditionOperator.IsNotEmpty -> R.string.monarch_conditioneditor_op_is_not_empty
    }
}
