@file:OptIn(ExperimentalMonarchApi::class)
@file:Suppress("TooManyFunctions", "ReturnCount") // Small tree operations kept together.

package dev.monarchui.components.intelligence.aiflow

import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.workflow.conditioneditor.MonarchCondition
import dev.monarchui.components.workflow.conditioneditor.MonarchConditionField

/** Reading and changing the tree of steps. */
internal object AiAutomationTree {
    fun trigger(catalog: MonarchAiAutomationCatalog, type: String): MonarchAiAutomationBlock? =
        catalog.triggers.firstOrNull { it.type == type }

    fun action(catalog: MonarchAiAutomationCatalog, type: String): MonarchAiAutomationBlock? =
        catalog.actions.firstOrNull { it.type == type }

    /** The value as people read it: an option's label, else the value itself. */
    fun valueText(param: MonarchAiAutomationParam, value: String?): String {
        if (value.isNullOrBlank()) return ""
        return param.options.firstOrNull { it.value == value }?.label ?: value
    }

    fun missing(block: MonarchAiAutomationBlock?, params: Map<String, String>): List<MonarchAiAutomationParam> =
        block?.params.orEmpty().filter { it.required && params[it.id].isNullOrBlank() }

    fun condition(
        condition: MonarchCondition,
        fields: List<MonarchConditionField>,
        words: MonarchAiAutomationWords,
    ): AiConditionText {
        val field = fields.firstOrNull { it.key == condition.field }
        val value = if (condition.operator.takesValue) {
            conditionValue(condition, field).ifEmpty { words.anything }
        } else {
            ""
        }
        val operator = words.operators[condition.operator.name] ?: condition.operator.name
        return AiConditionText(field?.label ?: condition.field, operator, value)
    }

    /** Every step, in reading order. */
    fun all(steps: List<MonarchAiAutomationStep>): List<MonarchAiAutomationStep> = steps.flatMap { step ->
        if (step is MonarchAiAutomationStep.Condition) {
            listOf(step) + all(step.then) + all(step.otherwise)
        } else {
            listOf(step)
        }
    }

    /** Every id in use. */
    fun ids(automation: MonarchAiAutomation): Set<String> = buildSet {
        automation.trigger?.let { add(it.id) }
        all(automation.steps).forEach { step ->
            add(step.id)
            if (step is MonarchAiAutomationStep.Condition) step.conditions.forEach { add(it.id) }
        }
    }

    /** An id no step of [automation] uses. */
    fun freshId(automation: MonarchAiAutomation): String {
        val used = ids(automation)
        return generateSequence(1) { it + 1 }.map { "step-$it" }.first { it !in used }
    }

    /** Rebuilds every list of steps, innermost first. [change] gets the list and the branch it is. */
    private fun map(
        steps: List<MonarchAiAutomationStep>,
        parent: String?,
        then: Boolean,
        change: (List<MonarchAiAutomationStep>, String?, Boolean) -> List<MonarchAiAutomationStep>,
    ): List<MonarchAiAutomationStep> = change(
        steps.map { step ->
            if (step is MonarchAiAutomationStep.Condition) {
                step.copy(
                    then = map(step.then, step.id, true, change),
                    otherwise = map(step.otherwise, step.id, false, change),
                )
            } else {
                step
            }
        },
        parent,
        then,
    )

    /** Puts [step] at [index] of the main list ([parent] `null`) or of a branch. */
    fun insert(
        automation: MonarchAiAutomation,
        parent: String?,
        then: Boolean,
        index: Int,
        step: MonarchAiAutomationStep,
    ): MonarchAiAutomation = automation.copy(
        steps = map(automation.steps, null, true) { list, at, branch ->
            if (at == parent && (parent == null || branch == then)) {
                list.toMutableList().apply { add(index.coerceIn(0, list.size), step) }
            } else {
                list
            }
        },
    )

    fun remove(automation: MonarchAiAutomation, id: String): MonarchAiAutomation =
        if (automation.trigger?.id == id) {
            automation.copy(trigger = null)
        } else {
            automation.copy(
                steps = map(automation.steps, null, true) { list, _, _ -> list.filter { it.id != id } },
            )
        }

    fun replace(automation: MonarchAiAutomation, next: MonarchAiAutomationStep): MonarchAiAutomation =
        automation.copy(
            steps = map(automation.steps, null, true) { list, _, _ ->
                list.map { if (it.id == next.id) next else it }
            },
        )

    /** A place a step can go. */
    data class Slot(val parent: String?, val then: Boolean, val index: Int)

    /** Every place a step could go, in reading order. */
    private fun slots(steps: List<MonarchAiAutomationStep>, parent: String?, then: Boolean): List<Slot> =
        steps.flatMapIndexed { index, step ->
            val inside = if (step is MonarchAiAutomationStep.Condition) {
                slots(step.then, step.id, true) + slots(step.otherwise, step.id, false)
            } else {
                emptyList()
            }
            listOf(Slot(parent, then, index)) + inside
        } + Slot(parent, then, steps.size)

    private fun slotOf(steps: List<MonarchAiAutomationStep>, id: String, parent: String?, then: Boolean): Slot? {
        steps.forEachIndexed { index, step ->
            if (step.id == id) return Slot(parent, then, index)
            if (step is MonarchAiAutomationStep.Condition) {
                val found = slotOf(step.then, id, step.id, true) ?: slotOf(step.otherwise, id, step.id, false)
                if (found != null) return found
            }
        }
        return null
    }

    /**
     * The automation with step [id] one place up ([by] -1) or down (1), in and
     * out of branches. A step never goes inside itself. `null` at the ends.
     */
    fun move(automation: MonarchAiAutomation, id: String, by: Int): MonarchAiAutomation? {
        val step = all(automation.steps).firstOrNull { it.id == id } ?: return null
        val now = slotOf(automation.steps, id, null, true) ?: return null
        val without = remove(automation, id)
        val places = slots(without.steps, null, true)
        val to = places.getOrNull(places.indexOf(now) + by) ?: return null
        return insert(without, to.parent, to.then, to.index, step)
    }

    /** Position of step [id] in its list: index from one, size, and whether it is in a "then" branch. */
    fun position(automation: MonarchAiAutomation, id: String): Triple<Int, Int, Boolean?>? {
        val slot = slotOf(automation.steps, id, null, true) ?: return null
        val parent = all(automation.steps).filterIsInstance<MonarchAiAutomationStep.Condition>()
            .firstOrNull { it.id == slot.parent }
        val list = when {
            parent == null -> automation.steps
            slot.then -> parent.then
            else -> parent.otherwise
        }
        return Triple(slot.index + 1, list.size, parent?.let { slot.then })
    }
}
