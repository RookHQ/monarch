@file:OptIn(ExperimentalMonarchApi::class)

package dev.monarchui.components.intelligence.aiflow

import dev.monarchui.ExperimentalMonarchApi
import dev.monarchui.components.workflow.conditioneditor.MonarchCondition
import dev.monarchui.components.workflow.conditioneditor.MonarchConditionField
import dev.monarchui.components.workflow.conditioneditor.MonarchConditionMatch
import dev.monarchui.components.workflow.conditioneditor.MonarchConditionValue
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

/** Everything that must still be filled in, in reading order. Empty when the automation can run. */
@ExperimentalMonarchApi
public fun monarchAiAutomationProblems(
    automation: MonarchAiAutomation,
    catalog: MonarchAiAutomationCatalog,
): List<MonarchAiAutomationProblem> = buildList {
    fun block(id: String, block: MonarchAiAutomationBlock?, params: Map<String, String>) {
        if (block == null) add(MonarchAiAutomationProblem(MonarchAiAutomationProblem.Kind.Unknown, id))
        AiAutomationTree.missing(block, params).forEach {
            add(MonarchAiAutomationProblem(MonarchAiAutomationProblem.Kind.Param, id, it.id))
        }
    }

    fun walk(steps: List<MonarchAiAutomationStep>) {
        steps.forEach { step ->
            when (step) {
                is MonarchAiAutomationStep.Action ->
                    block(step.id, AiAutomationTree.action(catalog, step.type), step.params)
                is MonarchAiAutomationStep.Condition -> {
                    val incomplete = step.conditions.any { it.problem(catalog.fields) != null }
                    if (step.conditions.isEmpty() || incomplete) {
                        add(MonarchAiAutomationProblem(MonarchAiAutomationProblem.Kind.Condition, step.id))
                    }
                    walk(step.then)
                    walk(step.otherwise)
                }
            }
        }
    }

    val trigger = automation.trigger
    if (trigger == null) {
        add(MonarchAiAutomationProblem(MonarchAiAutomationProblem.Kind.Trigger))
    } else {
        block(trigger.id, AiAutomationTree.trigger(catalog, trigger.type), trigger.params)
    }
    if (AiAutomationTree.all(automation.steps).none { it is MonarchAiAutomationStep.Action }) {
        add(MonarchAiAutomationProblem(MonarchAiAutomationProblem.Kind.Steps))
    }
    walk(automation.steps)
}

/**
 * The automation as one line of plain words, for a list, a confirmation or a
 * log: "When a form is submitted, send a message to Sales".
 */
@ExperimentalMonarchApi
public fun describeMonarchAiAutomation(
    automation: MonarchAiAutomation,
    catalog: MonarchAiAutomationCatalog,
    words: MonarchAiAutomationWords = MonarchAiAutomationWords(),
): String {
    fun phrase(block: MonarchAiAutomationBlock?, type: String, params: Map<String, String>): String =
        buildList {
            add(block?.phrase ?: block?.label ?: type)
            block?.params.orEmpty().forEach { param ->
                val value = AiAutomationTree.valueText(param, params[param.id])
                if (value.isEmpty() && !param.required) return@forEach
                param.before?.let(::add)
                add(value.ifEmpty { param.placeholder })
            }
        }.joinToString(" ")

    fun list(steps: List<MonarchAiAutomationStep>): String = steps.joinToString(", ${words.then} ") { step ->
        when (step) {
            is MonarchAiAutomationStep.Action ->
                phrase(AiAutomationTree.action(catalog, step.type), step.type, step.params)
            is MonarchAiAutomationStep.Condition -> {
                val joiner = if (step.match == MonarchConditionMatch.All) words.and else words.or
                val test = step.conditions.joinToString(" $joiner ") { condition ->
                    val (field, operator, value) = AiAutomationTree.condition(condition, catalog.fields, words)
                    listOf(field, operator, value).filter { it.isNotEmpty() }.joinToString(" ")
                }
                val no = if (step.otherwise.isEmpty()) "" else "; ${words.otherwise} ${list(step.otherwise)}"
                "${words.condition} $test, ${list(step.then).ifEmpty { words.nothing }}$no"
            }
        }
    }

    val trigger = automation.trigger
    val start = if (trigger == null) {
        words.somethingHappens
    } else {
        phrase(AiAutomationTree.trigger(catalog, trigger.type), trigger.type, trigger.params)
    }
    return "${words.whenever} $start, ${list(automation.steps).ifEmpty { words.nothing }}"
}

/** A condition as its three parts. */
internal data class AiConditionText(val field: String, val operator: String, val value: String)

/** The UTC day of [millis] as yyyy-MM-dd; java.time needs API 26. */
private fun isoDay(millis: Long): String = SimpleDateFormat("yyyy-MM-dd", Locale.ROOT)
    .apply { timeZone = TimeZone.getTimeZone("UTC") }
    .format(Date(millis))

/** The words for the value of [condition]; `null` shows [MonarchAiAutomationWords.anything]. */
internal fun conditionValue(condition: MonarchCondition, field: MonarchConditionField?): String {
    val value = condition.value
    val list = if (value is MonarchConditionValue.Date) {
        listOfNotNull(value.millis?.let(::isoDay))
    } else {
        value?.asList.orEmpty()
    }
    return list.joinToString(", ") { own -> field?.options?.firstOrNull { it.value == own }?.label ?: own }
}
